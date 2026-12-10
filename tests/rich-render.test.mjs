/**
 * rich-render.test.mjs — v0.56.0 富文本视觉加工管线（移植 voice_transcription richRender）
 *
 * 覆盖（全部走共享 markdown.js 的真实渲染，不 mock 内部函数）：
 *   1. 模块卡片化：含 h2 的结构化文档 → .mdr-hero 封面卡 + 每个 h2 一张 .mdr-sec 卡
 *   2. 编号章：`## 2 标题` / `## 📌 2 标题` → .mdr-no 两位补零 chip；无编号标题不误伤
 *   3. KPI 数字卡：「指标 | 数值」两列表格 → .mdr-kpis（标签 ≤20 / 值 ≤14 才升级）
 *   4. 议题彩色标签三形态（h3 编号议题 / 加粗独立段+列表 / 列表项加粗头+嵌套列表），
 *      同卡 ≥2 个才启用、六色轮换；普通小节与普通列表零误伤
 *   5. 待办/风险彩色徽章：负责人同名同色、截止琥珀/逾期红、优先级语义色、风险列表 ❗⚠️✅ 按 emoji 定色
 *   6. 时间轴：`彩点 emoji 片段N｜发言人｜**事件** ‖ 要点` 双栏行 → 可视化卡片（👤 发言人 + 四色圆环按 emoji）
 *   7. 注入边界：仅命中 .mdr-* 组件时注入一次 <style>，普通 Markdown 不注入；块引用内递归不做卡片化
 *   8. 导出壳：mdToHtml 全文档只注入一次组件 CSS，正文不重复内联 style；公众号纯文本不受影响
 *   9. 双副本：markdown.js 逐字一致、ai-service.js 模板段一致
 *
 * 运行: node tests/rich-render.test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('  ✓ ' + name); }
  else { failed++; console.log('  ✗ ' + name); }
}

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
new Function(fs.readFileSync(path.join(root, 'markdown.js'), 'utf8')).call(globalThis);
const renderMarkdown = globalThis.renderMarkdown;
const markdownRichCss = globalThis.markdownRichCss;
const markdownToWechat = globalThis.markdownToWechat;
new Function(fs.readFileSync(path.join(root, 'ai-service.js'), 'utf8') + '\nreturn globalThis.AiService;').call(globalThis);
const svc = globalThis.AiService;

const DOC = [
  '# Maple 电池包返工会议纪要',
  '',
  '**一句话结论：12/4 cutoff 前完成 1900+ 台返工。**',
  '',
  '## 0 会议信息',
  '',
  '| 指标 | 数值 |',
  '|---|---|',
  '| 已返工台数 | 1900+ |',
  '| 海运缺口 | 1297 |',
  '| 承诺交期 | 2026-12-04 |',
  '',
  '## 1 时间轴',
  '',
  '- 🔵 片段1｜Ben｜**复现背景** ‖ 4.19V 异常集中',
  '- 🟤 片段2｜Simon｜**MES 卡点** ‖ 仅 26 字段',
  '- 🔴 片段3｜Johnson｜**船期风险** ‖ 1297 台赶不上',
  '',
  '## 2 议题要点',
  '',
  '### 议题1：产线与资源',
  '',
  '- 返工线体 2 条',
  '',
  '### 议题2：MES 数据',
  '',
  '- 字段 26 → 181',
  '',
  '## 3 待办清单',
  '',
  '| 事项 | 负责人 | 截止日 | 优先级 |',
  '|---|---|---|---|',
  '| 扩字段 | Ben | 2026-12-02 | P0 |',
  '| label 到货 | Ben | 逾期 3 天 | P2 |',
  '',
  '## 4 未决与风险',
  '',
  '- ❗**船期锁定**：需空运拍板',
  '- ⚠️**UN38.3**：档期 3 周',
  '- ✅**返工线体**：已验收',
  '',
  '## 5 普通小节',
  '',
  '- 苹果',
  '- 香蕉',
].join('\n');

console.log('— 模块卡片化 / 编号章 —');
const out = renderMarkdown(DOC);
check('hero 封面卡 ×1', (out.match(/class="mdr-hero"/g) || []).length === 1);
check('6 个 h2 → 6 张 .mdr-sec 卡', (out.match(/class="mdr-sec"/g) || []).length === 6);
check('编号章两位补零 00..05', JSON.stringify([...out.matchAll(/class="mdr-no">(\d+)</g)].map((m) => m[1]))
  === JSON.stringify(['00', '01', '02', '03', '04', '05']));
const outEmoji = renderMarkdown('## 📌 2 现状与产线资源\n\n内容');
check('emoji 前缀编号标题同样上章', outEmoji.includes('<span class="mdr-no">02</span>📌 现状与产线资源'));
const outPlainHead = renderMarkdown('## 版本疑云\n\n内容');
check('无编号标题不误加章', !outPlainHead.includes('class="mdr-no"') && outPlainHead.includes('<h2>版本疑云</h2>'));

console.log('— KPI 数字卡 —');
check('指标|数值 表 → .mdr-kpis（3 格）', (out.match(/class="mdr-kpi"/g) || []).length === 3
  && out.includes('<div class="n">1900+</div>') && out.includes('<div class="l">已返工台数</div>'));
check('KPI 表不再输出朴素表格', !/class="mdr-sec"><h2><span class="mdr-no">00<\/span>[\s\S]*?<table>/.test(out)
  || !out.includes('<th>指标</th>'));
const outKpiGuard = renderMarkdown('# t\n\n## 0 数字\n\n| 指标 | 数值 |\n|---|---|\n| ' + '很长的标签'.repeat(6) + ' | 1 |\n| b | 2 |');
check('标签超 20 字不升级 KPI', !outKpiGuard.includes('class="mdr-kpis"') && outKpiGuard.includes('<table>'));

console.log('— 议题彩色标签 —');
const topics = [...out.matchAll(/class="mdr-topic mdr-topic-(\d)">([^<]+)</g)].map((m) => [m[1], m[2]]);
check('h3 编号议题 → 两个彩色标签（六色轮换下标 0,1）',
  topics.length === 2 && topics[0][1].includes('议题1') && topics[1][1].includes('议题2')
  && topics[0][0] === '0' && topics[1][0] === '1');
const outBold = renderMarkdown('# t\n\n## 0 议题\n\n**🏭 产线与资源**\n\n- a\n\n**📦 物料到货**\n\n- b');
check('加粗独立段 + 紧跟列表 → 标签（emoji 保留）', outBold.includes('class="mdr-topicline"')
  && outBold.includes('🏭 产线与资源') && outBold.includes('📦 物料到货'));
const outLi = renderMarkdown('# t\n\n## 0 议题\n\n- **🚢 物流船期**\n  - 细节一\n- **🛂 认证**\n  - 细节二');
check('列表项加粗头 + 嵌套列表 → 标签', outLi.includes('class="mdr-topicline"') && outLi.includes('🚢 物流船期'));
const outSingle = renderMarkdown('# t\n\n## 0 议题\n\n### 议题1：只有一个\n\n内容');
check('同卡仅 1 个候选不启用（防误伤）', !outSingle.includes('mdr-topic '));
check('普通小节零标签', (() => {
  const i = out.lastIndexOf('05');
  return i > 0 && out.slice(i).indexOf('mdr-topic') === -1;
})());

console.log('— 待办 / 风险彩色徽章 —');
check('负责人同名同色（Ben ×2 同 owner 类）', (() => {
  const m = [...out.matchAll(/class="mdr-badge mdr-owner-(\d)">Ben</g)].map((x) => x[1]);
  return m.length === 2 && m[0] === m[1];
})());
check('截止日琥珀 + 逾期红', out.includes('mdr-badge-bad">逾期 3 天')
  && out.includes('mdr-badge-warn">2026-12-02'));
check('优先级语义色 P0 红 / P2 绿', out.includes('mdr-badge-bad">P0') && out.includes('mdr-badge-ok">P2'));
check('风险列表 ❗⚠️✅ 按 emoji 定色', out.includes('mdr-badge-bad">❗') && out.includes('mdr-badge-warn">⚠️')
  && out.includes('mdr-badge-ok">✅'));

console.log('— 时间轴（片段N 双栏行） —');
check('片段N｜发言人｜事件 ‖ 要点 → 可视化卡片', out.includes('md-timeline') && out.includes('片段1')
  && out.includes('复现背景') && !out.includes('🔵 片段1｜'));
check('发言人 👤 上屏', out.includes('👤 Ben') && out.includes('👤 Simon'));
check('彩点 emoji 语义定色（蓝/棕/红）', out.includes('var(--tl-info,#0284c7)')
  && out.includes('var(--tl-warn,#b45309)') && out.includes('var(--tl-risk,#dc2626)'));

console.log('— 注入边界 —');
check('命中组件时注入一次 <style class="mdr-css">', (out.match(/class="mdr-css"/g) || []).length === 1);
const plain = renderMarkdown('# 标题\n\n普通段落\n\n- 苹果\n- 香蕉');
check('普通 Markdown 不注入 style、不加卡片', !plain.includes('<style') && !plain.includes('mdr-sec'));
check('块引用内递归不做卡片化', (() => {
  const q = renderMarkdown('> ## 引用标题\n>\n> 引用正文');
  return q.includes('<blockquote>') && !q.includes('mdr-sec');
})());
check('四空格缩进代码块内的 ## 不加章', renderMarkdown('    ## 1 不是标题').includes('## 1 不是标题'));

console.log('— 导出壳（mdToHtml） —');
const doc = svc.mdToHtml(DOC, 't');
check('全文档只注入一次组件 CSS', (doc.match(/\.mdr-badge\{/g) || []).length === 1);
check('正文徽章/KPI 进入导出（无重复内联 style）', doc.includes('mdr-badge') && doc.includes('mdr-kpis')
  && !doc.includes('class="mdr-css"'));
check('模块卡仍是 details.mod（不叠 .mdr-sec）', doc.includes('<details class="mod"') && !doc.includes('class="mdr-sec"'));
check('导出壳含导出日期与标题', doc.includes('AI Tool Box 导出') && doc.includes('Maple 电池包返工会议纪要'));

console.log('— 公众号纯文本不受影响 —');
const wc = markdownToWechat(DOC);
check('微信格式无 HTML 标签/无 mdr 类名', !wc.includes('mdr-') && !wc.includes('<div') && wc.includes('待办清单'));

console.log('— CSS 主题化约束 —');
const mdSrc = fs.readFileSync(path.join(root, 'markdown.js'), 'utf8');
check('组件颜色全部 var()+浅色兜底（无新写死深色值）',
  !mdSrc.includes('#0c1220') && mdSrc.includes('var(--bg-card,#ffffff)') && mdSrc.includes('var(--primary-a12,#eef2ff)'));
check('打印规则：卡片去阴影、hero 纹理隐藏', markdownRichCss().includes('@media print{.mdr-hero,.mdr-sec{box-shadow:none')
  && markdownRichCss().includes('.mdr-hero::after{display:none}'));

console.log('— 双副本 —');
check('markdown.js 逐字一致', fs.readFileSync(path.join(root, 'markdown.js'), 'utf8')
  === fs.readFileSync(path.join(root, 'chrome_extension', 'markdown.js'), 'utf8'));
const svcExt = new Function(fs.readFileSync(path.join(root, 'chrome_extension', 'ai-service.js'), 'utf8')
  + '\nreturn globalThis.AiService;').call(globalThis);
check('扩展副本 43 套模板与 K18 视觉套件一致',
  JSON.stringify(svcExt.SUMMARY_TEMPLATES) === JSON.stringify(svc.SUMMARY_TEMPLATES)
  && svcExt.SUMMARY_TEMPLATE_VISUAL === svc.SUMMARY_TEMPLATE_VISUAL);
check('扩展副本 summaryTemplatePrompt(K8) 一致', svcExt.summaryTemplatePrompt('K8', 'English', 'x')
  === svc.summaryTemplatePrompt('K8', 'English', 'x'));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
