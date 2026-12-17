/**
 * learning-cards.test.mjs — 学习卡（单词卡 / 句子卡）协议测试
 *
 * 覆盖:
 *   1. learning-cards.css 双副本逐字一致 + 主题令牌（不写死颜色）
 *   2. 两个页面副本都挂载样式、模式切换与生成按钮
 *   3. 两个 JS 副本都包含卡片生成/解析/渲染/历史回放链路
 *   4. 卡片核心代码段双副本逐字一致（防只改一边）
 *   5. prompt 契约：单词卡 sents/ipa/syn，句子卡 chunks/alts/structure
 *   6. 历史/导出/复制接线（kind:'cards' 分支）
 *   7. 卡片配图相关性门控（整词命中 / 泛词不作中心词 / 不退化单字 / 宁缺毋滥）
 *
 * 运行: node tests/learning-cards.test.mjs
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
const read = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

const css = read(path.join(root, 'learning-cards.css'));
const cssExt = read(path.join(root, 'chrome_extension', 'learning-cards.css'));
const html = read(path.join(root, 'english_learning.html'));
const htmlExt = read(path.join(root, 'chrome_extension', 'english_learning.html'));
const js = read(path.join(root, 'english_learning.js'));
const jsExt = read(path.join(root, 'chrome_extension', 'english_learning.js'));

console.log('— 1. 样式双副本 —');
check('learning-cards.css 双副本逐字一致', css === cssExt);
check('卡片样式只走主题令牌（无硬编码 hex 颜色）', !/#[0-9a-fA-F]{3,8}\b/.test(css));
check('卡片展示字体 Fraunces 600（随包）', css.includes("font-family: 'Fraunces Card'") && css.includes("--fc-serif: 'Fraunces Card'") && fs.existsSync(path.join(root, 'fonts', 'fraunces-latin-600.woff2')) && fs.existsSync(path.join(root, 'chrome_extension', 'fonts', 'fraunces-latin-600.woff2')));
check('Fraunces OFL 许可随字体分发', fs.existsSync(path.join(root, 'fonts', 'OFL-Fraunces.txt')) && fs.readFileSync(path.join(root, 'fonts', 'OFL-Fraunces.txt'), 'utf8').includes('SIL OPEN FONT LICENSE'));
check('卡片配图槽 + 无图渐变兜底', css.includes('.el-fc-media') && css.includes('.el-fc-media-fallback'));
check('卡组语速选择器样式', css.includes('.el-deck-rate-wrap') && css.includes('.el-deck-rate'));
check('卡组为居中 flex 卡堆（420px 卡；宽屏三列，窄屏 2/1）', css.includes('display: flex;') && css.includes('flex: 0 1 420px') && css.includes('@media (min-width: 1180px)') && css.includes('.el-deck { display: block; }'));
check('双面翻转结构（preserve-3d + backface）', css.includes('transform-style: preserve-3d') && css.includes('backface-visibility: hidden'));
check('句子卡更高一档（680 / 720）', css.includes('--fc-height: 680px') && css.includes('--fc-height: 720px'));
check('页面字级放大（root 19px / wrapper 1rem）', css.includes('html { font-size: 19px; }') && /body,\s*\n\.el-wrapper \{[^}]*font-size: 1rem/.test(css));
check('卡组标题与页面字体一致（WenKai 回退 + 继承）', css.includes("'Gilt WenKai SC', 'LXGW WenKai Medium'") && /--fc-serif:[^;]*Gilt WenKai SC/.test(css) && /\.el-deck-title \{[^}]*font-family: inherit/.test(css));
check('三张风格卡并排 + 风格标签样式', css.includes('.el-fc-style') && css.includes('.el-fc-badges') && css.includes('@media (min-width: 1180px)'));
check('减少动态偏好与打印降级', css.includes('prefers-reduced-motion') && css.includes('@media print'));
check('整页统一排版（body/.el-wrapper 文楷 + Fraunces 展示）', /body,\s*\.el-wrapper\s*\{[\s\S]{0,260}font-family:\s*'Gilt WenKai SC'/.test(css) && css.includes("--font-display: 'Fraunces Card', 'Fraunces', 'Gilt WenKai SC'"));
check('翻面命中层只开放可见面（喇叭可点）', css.includes('.el-fc-front,\n.el-fc-back { pointer-events: none; }') && css.includes('.el-flashcard.flipped .el-fc-back { pointer-events: auto; }'));
check('页面不再外链 Google Fonts', !html.includes('fonts.googleapis.com') && !htmlExt.includes('fonts.googleapis.com'));

console.log('— 2. 页面挂载（双副本） —');
for (const [name, doc] of [['web', html], ['ext', htmlExt]]) {
  check(name + ' 在页面样式之后加载 learning-cards.css', doc.indexOf('href="learning-cards.css') > doc.indexOf('</style>'));
  check(name + ' 有单词卡/句子卡模式按钮', doc.includes('data-card-mode="word"') && doc.includes('data-card-mode="sentence"'));
  check(name + ' 有生成学习卡按钮与提示', doc.includes('id="makeCardsBtn"') && doc.includes('id="cardModeHint"'));
  check(name + ' 有自动生成开关与自动卡区', doc.includes('id="autoCardsToggle"') && doc.includes('id="autoCardsSection"') && doc.includes('id="autoCardsContent"'));
  check(name + ' API 配置默认收起（collapsed + aria-expanded=false）', doc.includes('id="apiConfig-content"') && doc.includes('el-section-content collapsed') && doc.includes('aria-expanded="false"'));
}

console.log('— 3. JS 接线（双副本） —');
for (const [name, code] of [['web', js], ['ext', jsExt]]) {
  check(name + ' 生成入口 generateCards', code.includes('async function generateCards()'));
  check(name + ' 输入分诊 splitCardWords/Sentences', code.includes('function splitCardWords') && code.includes('function splitCardSentences'));
  check(name + ' prompt 构造 buildCardPrompt', code.includes('function buildCardPrompt'));
  check(name + ' JSON 解析 parseCardPayload', code.includes('function parseCardPayload'));
  check(name + ' 双面卡渲染 el-flashcard', code.includes('function renderWordFlashcard') && code.includes('function renderSentenceFlashcard'));
  check(name + ' 卡片 Markdown 导出 cardsToMarkdown', code.includes('function cardsToMarkdown'));
  check(name + ' 历史结果识别 kind:cards', code.includes("result.kind === 'cards'"));
  check(name + ' 翻面事件委托（click + keydown，覆盖结果区与自动卡区）', code.includes('function deckClick(') && code.includes('function deckKeydown(') && code.includes("['resultContent', 'autoCardsContent']"));
  check(name + ' 查询后自动生成学习卡', code.includes('async function autoGenerateCards(') && code.includes('detectAutoCardMode(') && code.includes('autoCardsToggle'));
  check(name + ' 卡片配图（Openverse + imageQuery + 缓存）', code.includes('api.openverse.org') && code.includes('imageQuery') && code.includes('hydrateCardImages') && code.includes('CARD_IMG_CACHE_KEY'));
  check(name + ' 卡片语速可选（0.5–1.2x，持久化并同步主滑杆）', code.includes('CARD_RATE_OPTIONS') && code.includes('function applyCardRate(') && code.includes('englishCardRate') && code.includes("speakText(speakBtn.getAttribute('data-speak'), 'en-US', cardRate)"));
  check(name + ' 生成按钮绑定', code.includes("bind('makeCardsBtn', generateCards)"));
  check(name + ' 卡片发音强制英文 + 音色匹配', code.includes("speakText(speakBtn.getAttribute('data-speak'), 'en-US', cardRate)") && code.includes('function pickVoice('));
  check(name + ' 无英文音色提示安装语音包', code.includes('系统未安装英文语音包'));
}

console.log('— 4. 卡片核心段双副本一致 —');
function cardBlock(code) {
  const a = code.indexOf('// ===== 学习卡（单词卡 / 句子卡） v0.58.0 =====');
  const b = code.indexOf('// 历史条目 content 为结构化 JSON（displayResult 可回放）');
  return a >= 0 && b > a ? code.slice(a, b) : '';
}
const bA = cardBlock(js), bB = cardBlock(jsExt);
check('卡片核心段长度 > 12KB', bA.length > 12000);
check('学习结果使用卡片网格且不污染学习卡 deck', js.includes('el-result-grid') && js.includes("resultRoot.className = 'el-result-grid'") && js.includes("root.className = ''") && css.includes('#resultContent.el-result-grid'));
check('卡片核心段双副本逐字一致', bA === bB);

console.log('— 5. prompt 契约 —');
check('单词卡 JSON schema 含 ipa/pos/tag/sents/tip/syn/imageQuery', ['"ipa"', '"pos"', '"tag"', '"sents"', '"tip"', '"syn"', '"imageQuery"'].every(k => bA.includes(k)));
check('句子卡 JSON schema 含 translation/structure/chunks/alts/imageQuery', ['"translation"', '"structure"', '"chunks"', '"alts"', '"imageQuery"'].every(k => bA.includes(k)));
check('示例句必须原样出现（防改写）', bA.includes('目标词必须在每句例句中原样出现') && bA.includes('sentence 必须逐字保留输入句'));
check('要求只返回 JSON（无 markdown 围栏）', bA.includes('只返回一个 JSON 对象') && bA.includes('不要 markdown 代码围栏'));
check('一次最多 3 个输入（每个 3 张风格卡）', bA.includes('const CARD_MAX = 3') && bA.includes('每个输入连续输出 core / context / expand') && bA.includes('每个输入连续输出 structure / context / upgrade'));
  check('三种风格与 style 字段契约', bA.includes('CARD_STYLES') && bA.includes("id: 'core'") && bA.includes("id: 'context'") && bA.includes("id: 'expand'") && bA.includes('"style":"core"') && bA.includes('"style":"structure"'));

console.log('— 6. 历史与导出 —');
check('历史回放走 displayResult 的 cards 分支', js.includes("if (result && result.kind === 'cards' && Array.isArray(result.cards))") && jsExt.includes("if (result && result.kind === 'cards' && Array.isArray(result.cards))"));
check('历史 Markdown 导出包含卡片分支', js.includes('md += cardsToMarkdown(') && jsExt.includes('md += cardsToMarkdown('));
check('历史 HTML 导出包含卡片分支', js.includes('renderMarkdown(cardsToMarkdown(') && jsExt.includes('renderMarkdown(cardsToMarkdown('));
check('复制/微信格式走 currentResultMd', js.includes('currentResultMd = cardsToMarkdown(mode, cards)'));

console.log('— 7. 卡片配图相关性门控（v0.60.4） —');
function imgSlice(src) {
  const a = src.indexOf('        // ===== 卡片配图（Openverse');
  const b = src.indexOf('        function hydrateCardImages(');
  return a >= 0 && b > a ? src.slice(a, b) : '';
}
const imgA = imgSlice(js), imgB = imgSlice(jsExt);
check('配图段长度 > 5KB（锚点有效，防空切片假通过）', imgA.length > 5000);
check('配图段双副本逐字一致', imgA === imgB && imgB.length > 5000);
check('缓存升 V7 并一次性清掉 V6 错图', imgA.includes("CARD_IMG_CACHE_KEY = 'englishCardImageCacheV7'")
  && imgA.includes("CARD_IMG_LEGACY_KEYS = ['englishCardImageCacheV6']") && js.includes('dropLegacyImageCache();'));
check('整词命中（scheduled 不算 schedule）', /titleSet\.has\(w\)/.test(imgA)
  && !/startsWith\(/.test(imgA) && !/IMG_STEM|\.replace\(\/\(es/.test(imgA));
check('多词查询要求中心词命中且 ≥2 实词命中', imgA.includes('tokens.length === 1 || (headHit && hits >= 2)'));
check('中心词跳过泛词 test/office/meeting', imgA.includes('IMG_GENERIC')
  && /tokens\.filter\(w => !IMG_GENERIC\.has\(w\)\)/.test(imgA) && imgA.includes('const strongHit ='));
check('重试链不再退化成单个泛词', !/parts\.slice\(0, 3\)\.forEach\(w => tries\.push\(w\)\)/.test(imgA)
  && !/tries\.push\(parts\[parts\.length - 1\]\)/.test(imgA)
  && /if \(t\.length > 2\) \{[\s\S]*?slice\(0, 2\)[\s\S]*?slice\(-2\)/.test(imgA));
check('词锚定作为最后兜底重试', imgA.includes('async function searchCardImage(query, used, anchor)')
  && imgA.includes('tries.push(anchorQ)'));
check('缓存键含锚定词，避免不同锚点共用一张图', imgA.includes("const ck = q0 + '|' + String(anchor || '').trim();")
  && imgA.includes('if (cache[ck] &&'));
check('同标题刷榜去重', imgA.includes('seenTitles.has(key)'));
check('择优限制在相关度前三', imgA.includes('if (cands.length >= 3) return;'));
check('配图缓存写回先重读合并（并发 hydrate 不再互相冲掉）',
  imgA.includes('function rememberCardImage(key, val)') && imgA.includes('rememberCardImage(ck,')
  && !/cache\[ck\] = \{ url: best\.url/.test(imgA));
check('AI 的 imageQuery 经 saneImageQuery 校验（中文/长句退回词本身）',
  /function saneImageQuery\(raw, fallbackQ\)/.test(imgA) && /\\u3400-\\u9fff/.test(imgA)
  && js.includes('imageQuery: saneImageQuery(card.imageQuery || card.image_query, word)')
  && js.includes('imageQuery: saneImageQuery(card.imageQuery || card.image_query, fallbackImageQuery(sentence))'));
check('槽位按 data-card-index 对齐 + 媒体槽带锚定属性',
  js.includes('host.dataset.cardIndex != null ? Number(host.dataset.cardIndex) : i')
  && js.includes('data-img-anchor=') && js.includes("slot.getAttribute('data-img-anchor')"));
check('prompt 要求 1–4 个纯英文具体名词且末词为主体',
  js.includes('1–4 个纯英文具体名词短语') && js.includes('最后一个词必须是要拍的那个主体')
  && js.includes('搜不到就留空') && jsExt.includes('1–4 个纯英文具体名词短语'));

console.log('\n结果: ' + passed + ' 通过, ' + failed + ' 失败');
process.exit(failed ? 1 : 0);
