/**
 * theme.test.mjs — 主题系统协议测试（v0.60.1 起 2 款）
 * 奶油 Cream（默认） / 鎏金 Gilt
 */
import fs from 'fs';
import path from 'path';
import url from 'url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.join(here, '..');
let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('  ✓ ' + name); }
  else { failed++; console.log('  ✗ ' + name); }
}

const css = fs.readFileSync(path.join(root, 'theme.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'theme.js'), 'utf8');
const cssExt = fs.readFileSync(path.join(root, 'chrome_extension', 'theme.css'), 'utf8');
const jsExt = fs.readFileSync(path.join(root, 'chrome_extension', 'theme.js'), 'utf8');

console.log('— 1. 双副本一致 —');
check('theme.css 双副本逐字一致', css === cssExt);
check('theme.js 双副本逐字一致', js === jsExt);

console.log('— 2. 注册表与切换行为 —');
const attrs = {};
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
};
globalThis.document = {
  readyState: 'loading',
  documentElement: {
    classList: { add() {}, remove() {} },
    setAttribute: (k, v) => { attrs[k] = v; },
  },
  getElementById: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }),
};
globalThis.window = globalThis;
globalThis.self = globalThis;
globalThis.top = globalThis;
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
globalThis.location = { pathname: '/workreport.html' };

new Function(js).call(globalThis);
const LFT = globalThis.LinguaFlowTheme;
check('LinguaFlowTheme API 暴露', !!LFT && typeof LFT.set === 'function');
check('主题总数 2', LFT.themes.length === 2);
const ids = LFT.themes.map(t => t.id);
check('lf-cream / lf-gilt 已注册', ids.includes('lf-cream') && ids.includes('lf-gilt'));
check('默认主题 lf-cream', LFT.get() === 'lf-cream');
const lightSeg = js.slice(js.indexOf("label: '浅色'"), js.indexOf("label: '深色'"));
const darkSeg = js.slice(js.indexOf("label: '深色'"), js.indexOf('DARK_THEMES'));
check('cream 在浅色组', lightSeg.includes('lf-cream'));
check('gilt 在深色组', darkSeg.includes('lf-gilt'));
check('DARK_THEMES 只登记 gilt', /DARK_THEMES\s*=\s*\{\s*'lf-gilt'\s*:\s*1\s*\}/.test(js));

const LIGHT = ['lf-cream'];
const DARK = ['lf-gilt'];
const DELETED = ['lf-iris', 'lf-celadon', 'lf-pine', 'lf-obsidian', 'lf-verdant', 'lf-paper', 'lf-mist', 'lf-sky', 'lf-graphite', 'lf-slate', 'lf-midnight', 'lf-orbit', 'lf-nocturne'];
let modeOk = true;
for (const id of LIGHT.concat(DARK)) {
  LFT.set(id, false);
  const want = DARK.includes(id) ? 'dark' : 'light';
  if (attrs['data-theme'] !== id || attrs['data-mode'] !== want) {
    modeOk = false; console.log('    ↳ 异常:', id, attrs['data-theme'], attrs['data-mode']);
  }
}
check('2 款 set() 后 data-theme/data-mode 正确', modeOk);

console.log('— 3. 删除主题零残留 + 迁移 —');
for (const id of DELETED) {
  check('theme.css 无 ' + id + ' 块/色板/选择器', !css.includes(id));
  check('theme.js 仅迁移表保留 ' + id + ' 键', !js.split("'" + id + "':").join('').includes(id));
}
const MIGRATE = {
  'lf-iris': 'lf-cream', 'lf-celadon': 'lf-cream', 'lf-pine': 'lf-gilt', 'lf-obsidian': 'lf-gilt',
  'lf-verdant': 'lf-cream', 'lf-paper': 'lf-cream', 'lf-mist': 'lf-cream', 'lf-sky': 'lf-cream',
  'lf-graphite': 'lf-gilt', 'lf-slate': 'lf-gilt', 'lf-midnight': 'lf-gilt',
  'lf-orbit': 'lf-gilt', 'lf-nocturne': 'lf-gilt',
  'cat-mocha': 'lf-gilt', 'cat-latte': 'lf-cream', 'lf-dawn': 'lf-cream', 'lf-tokyo': 'lf-gilt',
  'lf-bogus-unknown': 'lf-cream',
};
for (const [old, target] of Object.entries(MIGRATE)) {
  mem.set('linguaflow_theme', old);
  const got = LFT.get();
  check('残留 ' + old + ' → ' + target + '（且回写）', got === target && mem.get('linguaflow_theme') === target);
}
mem.delete('linguaflow_theme');

console.log('— 4. 变量块 —');
function firstRoot() {
  const m = css.match(/:root\s*\{([\s\S]*?)\n\}/);
  return m ? m[1] : '';
}
const rootBlock = firstRoot();
const cream = (css.match(/html\[data-theme="lf-cream"\]\s*\{([\s\S]*?)\n\}/) || [])[1] || '';
const gilt = (css.match(/html\[data-theme="lf-gilt"\]\s*\{([\s\S]*?)\n\}/) || [])[1] || '';
check(':root 默认块存在且为奶油主色', /--primary:\s*#a8643c/.test(rootBlock));
check(':root 默认背景为 #f5f1ea', /--bg-body:\s*#f5f1ea/.test(rootBlock));
check(':root 默认 color-scheme: light', /color-scheme:\s*light/.test(rootBlock));
check('奶油主题块存在（主色 #a8643c）', /--primary:\s*#a8643c/.test(cream));
check('鎏金主题块存在（主色 #d3ad6a）', /--primary:\s*#d3ad6a/.test(gilt));
check('鎏金钢青 accent2 #8fa6a3', /--accent2:\s*#8fa6a3/.test(gilt));
check('鎏金 color-scheme: dark', /color-scheme:\s*dark/.test(gilt));
check('鎏金变量块超过 90 项', (gilt.match(/--[\w-]+\s*:/g) || []).length > 90);
check('奶油变量块超过 70 项', (cream.match(/--[\w-]+\s*:/g) || []).length > 70);
check('默认块无青瓷/松烟/曜石残留', !rootBlock.includes('#2f7a68') && !rootBlock.includes('#8fbfa8'));

console.log('— 5. 色板 / 时间轴 / 字体 —');
check('2 款色板齐全', css.includes('swatch-lf-cream') && css.includes('swatch-lf-gilt'));
check('无已删色板', !css.includes('swatch-lf-celadon') && !css.includes('swatch-lf-pine') && !css.includes('swatch-lf-obsidian'));
check('时间轴仅鎏金深色覆盖', /html\[data-theme="lf-gilt"\] \.md-timeline/.test(css) && !css.includes('html[data-theme="lf-pine"] .md-timeline'));
check('打印浅色兜底仍在', css.includes('@media print') && css.includes('--tl-bg: #ffffff'));
check('霞鹜文楷子集存在', fs.existsSync(path.join(root, 'fonts', 'lxgw-wenkai-medium-gb1.woff2')) && fs.existsSync(path.join(root, 'chrome_extension', 'fonts', 'lxgw-wenkai-medium-gb1.woff2')));
check('霞鹜文楷 OFL 随包', fs.existsSync(path.join(root, 'fonts', 'OFL-LXGW-WenKai.txt')));
check('Gilt 质感层仍存在（字标渐变）', css.includes('html[data-theme="lf-gilt"] .wm-accent'));
// v0.60.3：鎏金字体设置与奶油一致 —— 字体栈只在 :root 定义一次，§12 鎏金层不得覆盖字体/字重/字距
const giltLayer = css.slice(css.indexOf('12. 鎏金'), css.indexOf('时间轴配色（v0.52.3'));
check('--font-display 仅 :root 一处定义（鎏金不覆盖字体栈）', (css.match(/--font-display\s*:/g) || []).length === 1 && giltLayer.length > 500);
check('鎏金层无 font-family/font-weight/letter-spacing/font-style 覆盖', !/(font-family|font-weight|letter-spacing|font-style)\s*:/.test(giltLayer));
check('鎏金层不覆盖 --font-display（注释外无声明）', !/--font-display\s*:/.test(giltLayer));
check('Instrument Serif 零残留（CSS 与双副本字体文件）', !css.includes("'Instrument Serif'") && !css.includes('instrument-serif') && !fs.existsSync(path.join(root, 'fonts', 'instrument-serif-latin.woff2')) && !fs.existsSync(path.join(root, 'fonts', 'instrument-serif-italic-latin.woff2')) && !fs.existsSync(path.join(root, 'chrome_extension', 'fonts', 'instrument-serif-latin.woff2')) && !fs.existsSync(path.join(root, 'chrome_extension', 'fonts', 'instrument-serif-italic-latin.woff2')));
check('控件高度令牌仍在', css.includes('--ctl-h:') && css.includes('--ctl-h-lg:'));
check('焦点环/滚动条/禁用态仍在', css.includes(':focus-visible') && css.includes('scrollbar-color') && css.includes('button:disabled'));

console.log('— 6. WCAG —');
function lum(hex) {
  hex = hex.replace('#', '');
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function getVar(block, name) {
  const m = block.match(new RegExp(name.replace(/[-]/g, '\\-') + ':\s*([^;]+);'));
  return m ? m[1].trim() : null;
}
const gDim = getVar(gilt, '--text-dim'), gBody = getVar(gilt, '--bg-body'), gCard = getVar(gilt, '--bg-card'), gLink = getVar(gilt, '--md-link');
const cDim = getVar(cream, '--text-dim'), cBody = getVar(cream, '--bg-body');
check('鎏金 text-dim/bg-body ≥4.5', ratio(gDim, gBody) >= 4.5);
check('鎏金 text-dim/bg-card ≥4.5', ratio(gDim, gCard) >= 4.5);
check('鎏金 md-link/bg-card ≥4.5', ratio(gLink, gCard) >= 4.5);
check('奶油 text-dim/bg-body ≥2.5（旧款底线）', ratio(cDim, cBody) >= 2.5);

console.log('\n结果: ' + passed + ' 通过, ' + failed + ' 失败');
process.exit(failed ? 1 : 0);
