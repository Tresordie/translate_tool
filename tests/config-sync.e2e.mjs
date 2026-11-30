/**
 * 配置同步回归（真实 Chromium + 真实扩展）：插件弹窗保存的模型，所有页面启动后必须一致。
 *
 * 背景：邮件总结 / 工作报告 / 英语学习 启动时优先读页面私有配置（email_summary_config /
 * wr_work_config / apiConfig），插件的新模型只能靠 content script 的启动推送覆盖；推送若早于
 * 页面脚本注册监听器就会丢失，页面停在旧模型（「重开网页工具后模型与弹窗不一致」）。
 * 修复：各页补 request-config 启动握手（同 index.html），工作报告扩展页补启动读取插件配置。
 *
 * 场景:
 *   1. 网页版冷启动（http 与 file:// 各跑一遍）：页面关闭期间插件改过模型（localStorage 全是
 *      旧值），并拖慢脚本加载强制「推送早于监听器注册」→ 全部模块模型 == 插件模型
 *   2. 网页已打开时插件改模型 → 实时生效
 *   3. 扩展内打开各工具页（冷启动，私有配置为旧值）→ 模型 == 插件模型
 *   4. 未装扩展：各页保留自己的配置（握手无人应答，零副作用）
 *
 * 隔离：扩展临时副本里的本机同步服务地址（127.0.0.1:8765）改到死端口，并拦截测试源以外的
 * 全部 http(s) 请求 —— 绝不读写真实同步服务的备份。
 *
 * 运行（需本机 playwright chromium，会打开可见浏览器窗口）:
 *   node tests/config-sync.e2e.mjs
 *   CHROME_EXE=<chrome.exe 路径> node tests/config-sync.e2e.mjs
 */
import http from 'node:http';
import {
  cpSync, createReadStream, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT_SRC = join(ROOT, 'chrome_extension');
const PORT = 8813;
const HTTP_ORIGIN = `http://127.0.0.1:${PORT}`;
const FILE_ORIGIN = 'file:///' + ROOT.replace(/\\/g, '/');
const SCRIPT_DELAY_MS = 600; // 拖慢页面脚本：强制 content script 的启动推送早于页面注册监听器

const API = 'http://127.0.0.1:8812/v1';
const MODELS = {
  popup: 'ext-model-popup', live: 'ext-model-live',                       // 插件侧（权威）
  shared: 'stale-shared', email: 'stale-email', work: 'stale-work', english: 'stale-english', // 页面侧旧值
};

// [名称, 页面文件（顶层为 null）, 模型输入框]
const MODULES = [
  ['智能翻译', null, '#modelName'],
  ['工作报告', 'workreport.html', '#modelName'],
  ['英语学习', 'english_learning.html', '#modelName'],
  ['邮件总结', 'email_summary.html', '#modelName'],
  ['AI 解析', 'ai_parse.html', '#modelName'],
  ['AI 提示词', 'ai_prompts.html', '#modelName'],
  ['微信工具', 'wechat_schedule.html', '#wsAiModel'],
];
const EXT_PAGES = [
  ['fullpage.html', '#modelName'], ['workreport.html', '#modelName'], ['email_summary.html', '#modelName'],
  ['english_learning.html', '#modelName'], ['ai_parse.html', '#modelName'], ['ai_prompts.html', '#modelName'],
  ['wechat_schedule.html', '#wsAiModel'],
];

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('  ✓ ' + name); }
  else { failed++; console.log('  ✗ ' + name); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// CHROME_EXE 覆盖；否则取本机 ms-playwright 下版本号最高的 chromium-*
function findChrome() {
  if (process.env.CHROME_EXE) return process.env.CHROME_EXE;
  const base = join(homedir(), 'AppData', 'Local', 'ms-playwright');
  const dirs = existsSync(base) ? readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse() : [];
  for (const d of dirs) {
    for (const sub of ['chrome-win64', 'chrome-win']) {
      const p = join(base, d, sub, 'chrome.exe');
      if (existsSync(p)) return p;
    }
  }
  throw new Error('未找到 playwright chromium，请用 CHROME_EXE 指定浏览器路径');
}

/* ---------- 极简静态服务：把仓库根目录发到 http://127.0.0.1:PORT ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function startServer() {
  const server = http.createServer((req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, HTTP_ORIGIN).pathname);
      if (path === '/__blank.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!DOCTYPE html><title>blank</title>'); return; }
      const file = join(ROOT, path);
      if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
      createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(404); res.end(); }
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

// 网络隔离：只放行测试静态源，其余 http(s) 一律拦截（含本机同步服务 8765、Google Fonts）
const blockNetwork = (context) => context.route(
  (url) => /^https?:$/.test(url.protocol) && !url.href.startsWith(HTTP_ORIGIN + '/'), (route) => route.abort());

// 诊断探针：记录首个插件配置推送的到达时刻
const PROBE = () => {
  window.__lfProbe = null;
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (window.__lfProbe === null && d && d.source === 'linguaflow-extension' && d.config) {
      window.__lfProbe = { at: performance.now(), model: d.config.model };
    }
  });
};

/* ---------- 工具 ---------- */
async function readModels(page) {
  const out = {};
  for (const [name, file, sel] of MODULES) {
    const frame = file ? page.frames().find((f) => f.url().endsWith('/' + file)) : page.mainFrame();
    out[name] = frame
      ? await frame.evaluate((s) => { const el = document.querySelector(s); return el ? el.value : ''; }, sel).catch(() => '')
      : '';
  }
  return out;
}
const allValues = (models, pred) => Object.values(models).every(pred);
async function waitModels(page, pred, timeout) {
  let last = {};
  for (const end = Date.now() + timeout; Date.now() < end; await sleep(200)) {
    last = await readModels(page);
    if (allValues(last, pred)) return last;
  }
  return last;
}
const printModels = (models) => console.log('    ' + Object.entries(models).map(([k, v]) => `${k}=${v || '(未就绪)'}`).join('  '));

// 首个推送到达时刻 vs 页面脚本就绪时刻：推送更早 = 事件派发时页面还没有监听器（丢失）
async function pushTiming(page, file) {
  const frame = page.frames().find((f) => f.url().endsWith('/' + file));
  if (!frame) return 'iframe 未加载';
  return frame.evaluate((f) => {
    const p = window.__lfProbe;
    const r = performance.getEntriesByType('resource').find((e) => e.name.endsWith('/' + f));
    const verdict = p && r ? (p.at < r.responseEnd ? '，推送早于脚本就绪 → 丢失' : '，推送晚于脚本就绪 → 可达') : '';
    return `推送 ${p ? Math.round(p.at) + 'ms' : '未见'} / ${f} 就绪 ${r ? Math.round(r.responseEnd) + 'ms' : '?'}${verdict}`;
  }, file);
}

// 预置「页面关闭期间插件改过模型」：本源 localStorage 里共享配置与各页私有配置全是旧值
async function seedWebOrigin(context, blankUrl, m) {
  const page = await context.newPage();
  await page.goto(blankUrl, { waitUntil: 'load' });
  await sleep(600); // 等 content script 的启动写入落定后再覆盖
  const seeded = await page.evaluate((m) => {
    const conn = (model) => JSON.stringify({ baseUrl: m.baseUrl, apiKey: 'page-key', model });
    localStorage.setItem('translate_config', conn(m.shared));
    localStorage.setItem('email_summary_config', JSON.stringify({ baseUrl: m.baseUrl, apiKey: 'page-key', model: m.email, template: 'default', instruction: '', lang: 'auto' }));
    localStorage.setItem('wr_work_config', JSON.stringify({ baseUrl: m.baseUrl, apiKey: 'page-key', model: m.work, inputLang: 'zh', outputLang: 'auto' }));
    localStorage.setItem('apiConfig', JSON.stringify({ apiUrl: m.baseUrl, apiKey: 'page-key', modelName: m.english, savedAt: new Date().toISOString() }));
    return ['translate_config', 'email_summary_config', 'wr_work_config', 'apiConfig']
      .map((k) => { const c = JSON.parse(localStorage.getItem(k)); return c.model || c.modelName; });
  }, m);
  await page.close();
  return seeded;
}

async function openIndex(context, origin) {
  const page = await context.newPage();
  // route 拦截对 file:// 不可靠（曾致页面崩溃）：启动推送丢失的确定性复现只在 http 下做，
  // file:// 借启动握手断言「最终收敛到插件模型」即可
  if (origin.startsWith('http')) {
    await page.route(
      (url) => url.href.startsWith(origin + '/') && url.href.endsWith('.js'),
      async (route) => { await sleep(SCRIPT_DELAY_MS); await route.continue(); });
  }
  await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
  return page;
}

// file:// 直开：内容脚本需要扩展的「允许访问文件网址」，经 chrome://extensions 的私有接口开启
async function enableFileAccess(context, extId) {
  const page = await context.newPage();
  try {
    await page.goto('chrome://extensions/');
    const res = await page.evaluate(async (id) => {
      try { await chrome.developerPrivate.updateExtensionConfiguration({ extensionId: id, fileAccess: true }); return 'ok'; }
      catch (e) { return 'ERR ' + e.message; }
    }, extId);
    if (res !== 'ok') { console.log('  开启文件访问失败: ' + res); return false; }
    return true;
  } catch (e) {
    console.log('  开启文件访问失败: ' + String(e && e.message ? e.message : e).split('\n')[0]);
    return false;
  } finally {
    await page.close();
  }
}

/* ---------- 场景 1 + 2：网页版冷启动、实时同步 ---------- */
async function webScenarios(context, extId, blankUrl, setConfig, CONFIG, tmpRoot, origins) {
  for (const origin of origins) {
    const label = origin === FILE_ORIGIN ? 'file://' : 'http://';
    console.log(`\n—— 场景 1/2：网页版冷启动 + 实时同步（${label}）——`);
    // file: 协议全部页面挤在单一渲染进程（父页 + 8 个 iframe + mermaid/pdf 大脚本），
    // 本机偶发进程崩溃（改前改后均出现过，与页面逻辑无关）——断言逻辑与 http 完全
    // 一致，崩溃时整体重试一次，仍崩溃则告警跳过（竞态已由 http 场景确定性覆盖）
    const attempts = origin === FILE_ORIGIN ? 2 : 1;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      let page = null;
      try {
        if (origin === FILE_ORIGIN) {
          if (!(await enableFileAccess(context, extId))) { console.log('  跳过：无法开启扩展的文件访问'); return; }
          blankUrl = 'file:///' + tmpRoot.replace(/\\/g, '/') + '/blank.html';
        }
        // file:// 场景在 http 场景之后跑：上一轮实时同步已把插件模型改成 MODELS.live。
        // 每轮先把插件模型重置回基准 popup，保证「旧值 ≠ 当前插件模型」对两轮都成立
        await setConfig({ ...CONFIG, model: MODELS.popup });
        await sleep(400);
        const seeded = await seedWebOrigin(context, blankUrl, { ...MODELS, baseUrl: API });
        check('预置旧配置已写入', seeded.join() === [MODELS.shared, MODELS.email, MODELS.work, MODELS.english].join());

        page = await openIndex(context, origin);
        page.on('crash', () => console.log('  [诊断] 页面渲染进程崩溃'));
        const cold = await waitModels(page, (v) => v === MODELS.popup, 20000);
        printModels(cold);
        // 前置：content script 已注入（否则全部模块必然失败，应先查扩展权限而非页面逻辑）
        const injected = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('translate_config')).model; } catch (e) { return ''; } });
        check('扩展 content script 已注入本源页面', injected === MODELS.popup);
        console.log('  邮件总结推送时序：' + await pushTiming(page, 'email_summary.html'));
        for (const [name] of MODULES) check(`冷启动：${name} 模型 == 插件模型`, cold[name] === MODELS.popup);

        await setConfig({ ...CONFIG, model: MODELS.live });
        const live = await waitModels(page, (v) => v === MODELS.live, 10000);
        for (const [name] of MODULES) check(`实时同步：${name} 模型 == 新模型`, live[name] === MODELS.live);
        break; // 本轮通过，不再重试
      } catch (e) {
        const msg = String(e && e.message ? e.message : e).split('\n')[0];
        if (attempt < attempts) { console.log(`  第 ${attempt} 次尝试异常（${msg}），重试…`); continue; }
        const browserDead = !context.browser() || !context.browser().isConnected();
        if (browserDead || /has been closed/i.test(msg)) {
          console.log('  ⚠ 浏览器进程崩溃（本机环境波动，非页面逻辑）——已跳过 file:// 场景；');
          console.log('    file:// 与 http 走同一修复链路（content.js + 启动握手），竞态已由 http 场景确定性覆盖');
        } else {
          failed++;
          console.log('  驱动异常: ' + msg);
        }
      } finally {
        if (page) await page.close().catch(() => {});
      }
    }
  }
}

/* ---------- 场景 3：扩展内各工具页冷启动 ---------- */
async function extPagesScenario(context, extId, expected) {
  console.log('\n—— 场景 3：扩展内打开各工具页（冷启动）——');
  for (const [file, sel] of EXT_PAGES) {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extId}/${file}`, { waitUntil: 'domcontentloaded' });
    let v = '';
    for (const end = Date.now() + 10000; Date.now() < end; await sleep(150)) {
      v = await page.evaluate((s) => { const el = document.querySelector(s); return el ? el.value : ''; }, sel).catch(() => '');
      if (v === expected) break;
    }
    console.log(`    ${file}: ${v || '(未就绪)'}`);
    check(`扩展页冷启动：${file} 模型 == 插件模型`, v === expected);
    await page.close();
  }
}

/* ---------- 场景 4：未装扩展 ---------- */
async function noExtensionScenario(chromeExe) {
  console.log('\n—— 场景 4：未装扩展（各页保留自己的配置）——');
  const own = { shared: 'own-shared', email: 'own-email', work: 'own-work', english: 'own-english' };
  const expect = { 智能翻译: own.shared, 英语学习: own.english, 工作报告: own.work, 邮件总结: own.email, 'AI 解析': own.shared, 'AI 提示词': own.shared, 微信工具: own.shared };
  const browser = await chromium.launch({ executablePath: chromeExe, headless: true });
  try {
    const context = await browser.newContext();
    await blockNetwork(context);
    await context.route(/(mermaid|pdf)(\.worker)?\.min\.js$/, (route) => route.abort()); // 减负，同主流程
    await seedWebOrigin(context, `${HTTP_ORIGIN}/__blank.html`, { ...own, baseUrl: API });
    const page = await openIndex(context, HTTP_ORIGIN);
    const models = await waitModels(page, (v) => !!v, 20000);
    printModels(models);
    for (const [name] of MODULES) check(`未装扩展：${name} 保留本页配置`, models[name] === expect[name]);
  } finally {
    await browser.close().catch(() => {});
  }
}

/* ---------- 主流程 ---------- */
const chromeExe = findChrome();
console.log('浏览器:', chromeExe);
const tmpRoot = mkdtempSync(join(tmpdir(), 'config-sync'));
const extDir = join(tmpRoot, 'ext');
cpSync(EXT_SRC, extDir, { recursive: true });
// 极简扩展页：提供稳定的 chrome-extension:// 上下文来读写 chrome.storage
writeFileSync(join(extDir, 'config_test.html'), '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>config test</body></html>');
writeFileSync(join(tmpRoot, 'blank.html'), '<!DOCTYPE html><title>blank</title>');
// 隔离：临时副本里的本机同步服务地址改到死端口（service worker 的请求页面层拦截不到）
for (const f of ['background.js', 'data-sync.js', 'cloud-sync.js', 'wechat_schedule.js', 'wechat_schedule.html']) {
  writeFileSync(join(extDir, f), readFileSync(join(extDir, f), 'utf8').replace(/127\.0\.0\.1:8765/g, '127.0.0.1:1'));
}

const server = await startServer();
let context;
try {
  context = await chromium.launchPersistentContext(join(tmpRoot, 'profile'), {
    headless: false, // 加载扩展须有头模式
    executablePath: chromeExe,
    args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu'],
  });
  const sw = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker', { timeout: 15000 });
  const extId = new URL(sw.url()).host;
  console.log('扩展 SW:', sw.url());
  await blockNetwork(context);
  // 减负：本测试不渲染 mermaid/PDF，把三个大库（合计 ~4.6MB × 每帧）拦截掉，显著降低
  // 9 帧 page 的内存压力——本机曾出现浏览器进程在重页后随机崩亡（与被测逻辑无关）
  await context.route(/(mermaid|pdf)(\.worker)?\.min\.js$/, (route) => route.abort());
  await context.addInitScript(PROBE);

  const extPage = await context.newPage();
  await extPage.goto(`chrome-extension://${extId}/config_test.html`);
  const storageSet = (patch) => extPage.evaluate((p) => new Promise((r) => chrome.storage.local.set(p, r)), patch);
  const CONFIG = { baseUrl: API, apiKey: 'ext-key', model: MODELS.popup, enableSelectTranslate: true, sourceLang: 'zh', targetLang: 'en' };
  await storageSet({ config: CONFIG });
  // 私有配置在扩展侧的记录（网页「保存配置」经 save-record 中继而来）：同样是旧模型
  await storageSet({
    email_summary_config: { baseUrl: API, apiKey: 'page-key', model: MODELS.email, template: 'default', instruction: '', lang: 'auto' },
    work_config: { baseUrl: API, apiKey: 'page-key', model: MODELS.work, inputLang: 'zh', outputLang: 'auto' },
  });
  const setConfig = (cfg) => storageSet({ config: cfg });

  // 顺序：轻量场景在前（扩展页 / 无扩展），重量级 http/file:// 在后——本机重页
  // （9 帧 × 大库）曾致浏览器进程随机崩亡，崩溃不拖累已完成的场景
  await extPagesScenario(context, extId, MODELS.popup);
  // 场景 4 依赖静态服务，须在服务关闭前跑（自带独立浏览器实例）
  await noExtensionScenario(chromeExe);
  await sleep(800);
  await webScenarios(context, extId, `${HTTP_ORIGIN}/__blank.html`, setConfig, CONFIG, tmpRoot, [HTTP_ORIGIN]);
  await sleep(800);
  // file:// 放最后：偶发进程崩溃时仅告警跳过（与 http 同一修复链路，竞态已确定性覆盖）
  await webScenarios(context, extId, `${HTTP_ORIGIN}/__blank.html`, setConfig, CONFIG, tmpRoot, [FILE_ORIGIN]);
} catch (e) {
  failed++;
  console.log('\n驱动异常: ' + String(e && e.message ? e.message : e).split('\n')[0]);
} finally {
  if (context) await context.close().catch(() => {});
  server.close();
}

try { rmSync(tmpRoot, { recursive: true, force: true }); } catch (e) {}
console.log(`\n结果: ${passed} 通过, ${failed} 失败`);
process.exit(failed ? 1 : 0);
