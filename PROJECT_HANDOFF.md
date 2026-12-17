# PROJECT_HANDOFF — LinguaFlow

> 本文档面向接手本项目的 AI 模型 / 开发者，记录项目当前状态、架构、关键决策与待办事项，避免重复踩坑。
>
> **当前版本**：v0.60.4 · 2026-12-17
> **仓库**：GitHub `Tresordie/translate_tool` · Gitee `simonyuan2019/translate_tool`（双远端推送，`origin` 同时配置 fetch GitHub + push 两个）

---

## 1. 项目简介

LinguaFlow 是一个基于大模型 API（OpenAI 兼容 `/chat/completions` 接口）的 AI 翻译 + 效率工具集，包含两个形态：

- **网页版** `index.html` — 8 个 Tab：智能翻译 / 工作报告 / 任务清单 / 英语学习 / 邮件总结 / AI 解析 / AI 提示词 / 微信工具
- **Chrome 扩展** `chrome_extension/` — Popup 翻译弹窗 + Side Panel 侧边栏（同 8 个模块）+ 划词翻译 + 右键菜单
- **本机服务** `wechat_scheduler/`（v0.26.0 起）— 微信定时消息后端：系统 PowerShell 模拟操作微信窗口发送（零 pip 依赖，引擎移植自 wxtimer）+ 定时调度 + 局域网静态托管（纯 Python 标准库，详见 §3.12）

所有页面共用：
- `theme.css` / `theme.js` — 2 款主题体系（奶油 Cream（默认）/ 鎏金 Gilt）+ 玻璃拟态/噪点质感；v0.60.1 删除 青瓷 Celadon / 松烟 Pine / 曜石 Obsidian，此前已删除靛蓝 Iris
- `ai-service.js`（网页版根目录 & `chrome_extension/ai-service.js`）— AI 配置读写 + chat 调用 + 任务抽取 + 提示词生成

## 2. 当前功能矩阵

| 模块 | 网页 | 扩展 Popup | 扩展 Side Panel |
|------|------|-----------|-----------------|
| 智能翻译 | ✅ 主 Tab | ✅ 默认页 | ✅ Tab 1 |
| 工作报告 | ✅ iframe | ✅ 新标签页按钮 | ✅ Tab 2 |
| 任务清单 | ✅ iframe | ✅ 新标签页按钮 | ✅ Tab 3 |
| 英语学习 | ✅ iframe | ✅ 新标签页按钮 | ✅ Tab 4 |
| 邮件总结 | ✅ iframe | ✅ 信封图标按钮 | ✅ Tab 5 |
| AI 解析 | ✅ iframe | ✅ 新标签页按钮 | ✅ Tab 6 |
| AI 提示词 | ✅ iframe | ✅ 新标签页按钮 | ✅ Tab 7 |
| 微信工具 | ✅ iframe | ✅ 新标签页按钮 | ✅ Tab 8 |

> 上表除「微信工具」外的模块，**记录与配置均跨端双向同步**（v0.25.x）：任一端产生的数据实时互通到另两端（机制见 §3.9），智能翻译历史/任务清单为实时上屏，其余模块落盘同步（刷新可见）。微信工具的任务/历史存于本机 `wechat_scheduler` 服务（REST API），多端访问天然一致，**不需要也不允许**再加进 RECORD_SYNC_KEYS 映射（见 §3.12）。
>
> **结果导出能力（v0.25.11 引入，v0.46.0 扩至 6 处）**：智能翻译（网页版 `index.html` + 扩展全页 `fullpage.html`，转「译文」）、工作报告 / 邮件总结 / AI 解析 / AI 提示词（转结果）、微信工具（转 AI 总结）的结果区均有「微信格式」按钮——一键把 AI 输出转成可直接粘贴到微信发送的纯文本（详见 §3.11）。

## 3. 关键架构决策

### 3.1 iframe 子页面复用
网页版的「工作报告 / 任务清单 / 英语学习 / 邮件总结 / AI 解析 / AI 提示词」全部通过 iframe 嵌入独立 HTML 页面（`workreport.html` / `todolist.html` / `english_learning.html` / `email_summary.html` / `ai_parse.html` / `ai_prompts.html`）。Chrome 扩展的 Side Panel 同样用 iframe 复用这些页面（`chrome_extension/` 下各有一份副本）。

**好处**：一套代码两端用；**代价**：主题/配置同步要靠 `postMessage` + `localStorage` 双通道。

### 3.2 配置权威源（重要 ⚠️）
**Chrome 扩展是配置的权威源**。插件保存的配置会通过 `chrome.storage.local` + `postMessage` 实时推送到所有已打开的工具页。页面内手工保存的配置会被插件同步覆盖。

实现位置：`ai-service.js` 的 `initConfigSync()`。v0.18.0 修复：`initConfigSync` 现在同步写入 `localStorage('translate_config')`，确保 `chat()` 读到的永远是最新配置（之前只更新内存变量，AI 解析/提示词页面无法立即生效）。

⚠️ **v0.25.10 关键规则：`config` 是共享键的局部写入必须「读取-合并-写入」**。`chrome.storage.local.config` 有多个写入方：popup 写全字段（含 `enableSelectTranslate/sourceLang/targetLang`），而侧边栏、`AiService.saveConfig`（AI 解析/提示词等）、网页设置页（`content.js → background` 的 `linguaflow:saveConfig` 桥）只携带 API 三字段。历史上这些局部写入整替换 config，把扩展侧字段静默抹掉——划词开关「关了又开」（判定为 `!== false` 默认开启语义）即此根因。**新增任何只携带部分字段的 config 保存路径时，一律先 `get(['config'])` 合并再 `set`**（参考 `background.js` 桥 / `sidepanel.js` / `ai-service.js` 的 v0.25.10 写法）；整对象写入方可直接 set（popup/fullpage）。

### 3.3 主题同步
- 网页版各 iframe 通过 `postMessage({type: 'theme-change', theme})` 从父页接收主题
- 扩展的 Side Panel 通过 `chrome.storage.local` + `postMessage` 同步到各 iframe
- `theme.js` 在 sidepanel.html 内会**跳过**自己的 FAB 注入逻辑（避免与侧边栏自带主题按钮冲突）— 这是 v0.16.1 修复

### 3.4 主题系统架构（v0.19.x 全新重做，v0.20.0 增补）
> **现行状态见 §3.4.1（v0.60.3）**：只有奶油 Cream（默认）/ 鎏金 Gilt 两款，且鎏金字体设置已与奶油一致。下面 6 款是 v0.20.0 时代的历史架构描述，仅作背景留档。
`theme.css` / `theme.js` 由「12 款 Catppuccin」重做为 **6 款极简高级感主题（低饱和苹果风）**：
- **浅色 3 款**：纸感白 `lf-paper` / 雾霭 `lf-mist` / 奶油 `lf-cream`；**深色 3 款**：石墨 `lf-graphite`（默认）/ 板岩 `lf-slate` / **夜曲 `lf-midnight`（v0.20.0 重设计：深海靛背景 × 电子蓝 #6E7BFF 主色，替代原暖调紫罗兰）**
- 每款主题在 `html[data-theme]` 块内**自洽定义全部变量**（81 个），不再依赖旧版全局深色/浅色覆盖
- **明暗分组改为 `html[data-mode="light|dark"]`**：`theme.js` 的 `applyTheme()` 在设置主题同时设置 `data-mode`；页面/质感层选择器统一按 `data-mode` 分组，替代旧版 `html[data-theme^="cat-latte"]` 前缀判断 → 未来新增主题无需再改选择器
- **旧主题自动迁移**：`getSavedTheme()` 内置 12 个 `cat-*` → 新主题映射，老用户保存的主题自动落到同明暗的新主题
- ⚠️ **改动主题时注意**：`theme.css` / `theme.js` 根目录与 `chrome_extension/` 下各有一份副本，两份现均**逐字一致**（`tests/theme.test.mjs` 断言），必须同步修改

#### 3.4.1 主题全集与新增主题的注册点（v0.60.3 更新）

**2 款 = 浅 1 + 深 1**（`lf-*` 前缀，`theme.css` 第 1 节按块定义；v0.55.0 删除 9 款旧主题、v0.60.1 删除 青瓷 Celadon / 松烟 Pine / 曜石 Obsidian；`tests/theme.test.mjs` 81 项锁定）：

| 明暗 | 主题 id | 名称 | 配色来源 |
|---|---|---|---|
| 浅 | `lf-cream` | 奶油 Cream（**默认**，同时锚定 `:root` 回退） | 暖调米白 #f5f1ea × 焦糖棕 #a8643c |
| 深 | `lf-gilt` | 鎏金 Gilt（v0.57.0） | 自研编辑级（墨黑暖底 × 古金 #d3ad6a × 钢青 #8fa6a3；字体与奶油一致，v0.60.3 起不覆盖 `--font-display`，只保留金边/纸纹质感层） |

> **v0.47.2 试制后又全部删除的 6 款**（勿重复踩坑，色值留档便于复用）：晨曦 Dawn（Rosé Pine Dawn `#faf4ed`/`#286983`/`#907aa9`）、极地 Polar（Nord Snow Storm `#eceff4`/`#5e81ac`/`#88c0d0`）、和纸 Washi（Kanagawa Lotus `#f6f1d2`/`#4d699b`/`#c84053`）、东京夜 Tokyo（Tokyo Night `#1a1b26`/`#7aa2f7`/`#bb9af7`）、深林 Forest（Everforest Dark `#2d353b`/`#a7c080`/`#dbbc7f`）、玫瑰松 Rosé（Rosé Pine `#191724`/`#c4a7e7`/`#eb6f92`）。六款的变量块/色板/`THEME_GROUPS`/`DARK_THEMES` 均已清理，`theme.css` 回到 2080 行、`theme.js` 247 行；grep `lf-dawn|lf-polar|lf-washi|lf-tokyo|lf-forest|lf-rose` 只剩 `getSavedTheme()` 的迁移键。
> **删除主题的兜底迁移（重要规则）**：主题 id 一旦发布过又被删，本地 `localStorage('linguaflow_theme')` 的残留值会指向不存在的 `html[data-theme]` 块——CSS 变量全部回落到 `:root`（= cream 浅色），且 `DARK_THEMES[id]` 为 undefined 会把 `data-mode` 判成 `light`，选过深色的用户被静默变浅色。故 `getSavedTheme()` 迁移 map 统一登记：**浅色残留 → `lf-cream`**（iris/celadon/verdant/paper/mist/sky/dawn/polar/washi/cat-latte），**深色残留 → `lf-gilt`**（pine/obsidian/graphite/slate/midnight/orbit/nocturne/tokyo/forest/rose/cat-mocha）。未知 id 一律回落 `lf-cream` 并写回存储。**以后删主题必须在这里补映射，且目标必须是仍存在的 id。**

**新增一款主题只需改 3 处 × 2 副本**（别再漏）：① `theme.css` 第 1 节加 `html[data-theme="lf-xxx"]` 变量块——**按 106 项超集协议写全**（现存 cream 为 85 项旧块，不回改）（`--primary/-light/-dark`、`--accent/-2`、`--neon-*`、`--orange/--red/--blue`、6 组 `-rgb` 三元组 + `--green`/`--green-a12`、`--bg-dark/--bg-gradient/--bg-body/--bg-card/--bg-card2/--bg-elevated`、`--glass-bg/-border/-shadow`、`--text/-secondary/-dim/-strong`、全套 alpha 变体、`--md-*` 9 项、`--orb/--scanline/--grid/--star/--glow/--card-border-glow/--noise-opacity`、`--header-gradient`/`--btn-gradient`/`--focus-ring`/`--scrollbar-*`、`color-scheme`），**不要写 `:root`**（`:root` 只归默认主题 cream）；② 第 6 节色板区加 `.theme-swatch.swatch-lf-xxx`；③ `theme.js` 的 `THEME_GROUPS` 对应明暗分组的 `themes` 数组加一行 + 深色主题同时登记进 `DARK_THEMES`（漏登记会让 `data-mode` 判成浅色，深色页面级质感层全部失效）。
**自检口径**：正文 `--text` 对 `--bg-body` ≥6.6:1、`--text-secondary` ≥4.5:1、`--text-dim` ≥3:1；背景不用纯黑/纯白（暗色非纯黑是灵感库硬规则）；`--btn-gradient` 亮端配白字时靠共享层 `text-shadow` 兜底。**v0.54.0 起改主题后必跑 `node tests/theme.test.mjs`**（v0.60.3 为 **81 项**：2 款注册一致性 + 13 删除 id 零残留/兜底迁移/`:root` 奶油锚定/变量块/WCAG/控件精修层/鎏金字体与奶油一致（`--font-display` 单点声明、§12 零字体覆盖、Instrument Serif 零残留）/霞鹜文楷 OFL/双副本）。
**若新主题要换展示字体**（鎏金 v0.57.0–v0.60.2 曾用此做法，v0.60.3 已按用户要求废止——鎏金字体设置与奶油一致，不要给单个主题覆盖字体栈/标题字重字距；下面流程留档备查）：字体文件放 `fonts/`（根 + `chrome_extension/fonts/` 各一份，CSS 用同一相对路径 `fonts/xxx.woff2`，双副本才能逐字一致），并只在 `@media screen { html[data-theme="lf-xxx"] { --font-display: … } }` 里覆盖，避免打印与其它主题吃到。中文展示字先试本机 `LXGW WenKai Medium`（霞鹜文楷），再嵌子集：`python -m fontTools.subset LXGWWenKai-Medium.ttf --text-file=<GB2312一级字+UI汉字> --flavor=woff2`（需 `pip install fonttools brotli`），840KB 覆盖 3758 常用字，生僻字逐字回落；字体随包分发必须带 `fonts/OFL-LXGW-WenKai.txt`（OFL 1.1）。

**v0.60.3 鎏金字体与奶油对齐（当前规则）**：`theme.css` 第 12 节鎏金层不得再出现 `--font-display`、`font-family`、`font-weight`、`letter-spacing`、`font-style` 声明（`.hero-sub` 字距与 em 斜体改写已删，仅留 em 古金色）；两主题共用 `:root` 的 `--font-display`（Syne→Plus Jakarta Sans→Noto Sans SC）与 `--font-ui`（Inter→Noto Sans SC）及同一套标题字重/字距，切换主题只换配色与金边/纸纹材质。Instrument Serif 两枚 woff2 与 `@font-face` 已删除（英语学习页用随包 Fraunces 600，不依赖它）；霞鹜文楷子集保留（英语学习页 `body/.el-wrapper` 与学习卡，两款主题共用）。`tests/theme.test.mjs` 锁定：`--font-display` 全文件仅 1 处声明、§12 无字体类覆盖、Instrument Serif 零残留（CSS 与双副本字体文件）。

#### 3.4.2 立体感令牌体系（v0.47.3 新增，改阴影前必读）

**问题**：升级前 `--shadow-1..4` 是 `:root` 里写死的纯黑单层阴影，10 套主题共用一套黑影——浅底发脏、深底发灰，卡片/控件都像"贴纸"没有厚度；而每套主题其实早就定义了自己的 `--shadow-tint-rgb`（投影染色三元组）却几乎没人用。

**做法**（全部在 `theme.css`，双副本；**只动变量与共享层，不动 10 个主题块**）：

1. **阴影刻度改为"色相 + 三层结构"**（第 8 节 `:root`）：`--shadow-1..4` = 接触阴影（贴地 1px）+ 定向主投影 + 环境光遮蔽；颜色写成 `rgba(var(--shadow-tint-rgb,0,0,0), α)`。**关键坑**：`--shadow-tint-rgb` 是**逗号三元组**，`var()` 的**回退也必须写成三元组**（`var(--shadow-tint-rgb,15,23,42)`），写成 `var(--shadow-tint-rgb, black)` 会让整条声明在计算值阶段失效 → 阴影整体消失。
2. **浅/深两档强度**（`html[data-mode="light"]` / `html[data-mode="dark"]`）：浅色**只留色相投影、不加黑**（纸感干净）；深色在色相层外再叠一层纯黑做环境遮蔽（避免发灰泛蓝）。
3. **4 个立体面令牌**（同两个 mode 块内定义，浅深各一套）：`--bevel-top` 顶缘受光（浅 .90 白 / 深 .12 白，统一"光从左上来"）、`--bevel-bottom` 底部接触线（给卡片厚度）、`--inset-field` 内凹面（上方暗 + 底部受光，用于输入框/凹槽）、`--vignette` 画布四周压暗（`.bg-canvas` 的 inset 阴影，浅 .07 / 深 .38）。
4. **第 8b 节「立体感增强层」**（位置在**第 8 节末尾、第 9 节之前**，为的是压过第 2/6 节基础规则、第 12 节青屿专属层已随 v0.55.0 删除）：控件三态（静置 `--shadow-1` → 悬停 `--shadow-2` → 按下 `--inset-field`）、浮层层级（`.theme-panel`/弹窗/抽屉 → `--shadow-4`，Toast → `--shadow-3`）、内容面抬升（`.el-result-card`/`.word-card`/`.kb-col`/`.side-card` → `--shadow-2`）。**新增"有体积"的控件就往 8b.1 的类名列表里加**，别在各页面写死阴影。
5. **页面级联动**：`english_learning.html` 的 `--el-shadow-sm/md/lg/xl/hover` 已改接全局刻度 + `--bevel-top`（写死黑阴影的地方一律换成变量）；`todolist.html` 分段控件 `.filter-group` 凹槽改用 `--inset-field`。

**注意**：`--glass-shadow` 仍是**每套主题自洽定义**的 4 层玻璃阴影（第 1 节），8b 层只在卡片基座额外补 `var(--bevel-bottom)`；改主题块时不要删 `--shadow-tint-rgb`（删了会走三元组回退，各主题的投影色相一起丢）。新增/修改主题专属层时沿用 `var(--shadow-2/3), var(--bevel-top), 品牌色辉光` 组合写法（原第 12 节青屿专属层已随 v0.55.0 删除）。

### 3.5 Side Panel 现代极简 UI（v0.18.0）
`sidepanel.css` 完全重写：
- 浅灰白背景 `#F8F9FA` / 深色 `#121212` / 主色 `#4F46E5`
- 12px 圆角卡片 + 微阴影 + 1px 极细边框
- 顶部栏 `backdrop-filter: blur(12px)` 毛玻璃
- 系统无衬线字体（移除了 Google Fonts 依赖）
- 暗色模式通过 `html[data-mode="dark"]` 自动适配

### 3.6 品牌命名：UI 文案 vs 代码标识（重要 ⚠️）
产品**界面可见标题已统一改为 `AI Tool Box`**（index.html 主标题/footer、扩展 Popup、Side Panel、fullpage、各子页面 `<title>`/footer、`manifest.json` name、`_locales` appName、右键菜单、划词翻译浮窗 brand）。

但以下**代码标识符仍保留 `LinguaFlow`，不可改名**（改了会破坏用户已有数据或跨页面契约）：
- `localStorage` 键 `linguaflow_theme`（主题持久化）
- `window.LinguaFlowTheme`（theme.js 对外 API，被各页面调用）
- DOM id / class：`#linguaflow-tooltip`、`.lf-*`（划词翻译浮窗）
- `todolist.js` 中 iCalendar `PRODID:-//LinguaFlow//TodoList//EN`

主标题字体为 **Sora**（Google Fonts，与 Syne/Jakarta/Inter 一并异步加载）；Side Panel 因 v0.18.0 起刻意移除 Google Fonts 依赖，改用系统级字体栈。

### 3.7 AI 服务层（`ai-service.js`）
1849 行（网页版）/ 1865 行（扩展版），IIFE 封装暴露 `window.AiService`：
- `initConfigSync()` — 配置读写 + 监听插件广播
- `chat({messages, options})` — OpenAI 兼容 chat/completions（内部经 `buildUrl()` 归一化地址、经 `proxyFetch()` 走跨域通道）
- `proxyFetch(url, options)` — **跨域请求通道，各页面统一入口**（详见 §3.10）；返回值 Response 兼容 `ok/status/text()/json()`
- `proxyFetchStream(url, options, onChunk)` — **流式跨域请求通道（v0.25.5）**：SSE 解析、直连→桥接分片回落、空闲超时、signal 取消；错误带 `_pfStreamPhase/_pfStreamPartial`（详见 §3.10 流式通道）
- `buildUrl(baseUrl)` — **唯一做了地址归一化的地方**：清理控制字符与空白、全角「：」「／」、尾斜杠、以及用户误填的重复 `/chat/completions`。v0.25.5 起全模块统一使用
- `normalizeBaseUrl(baseUrl)` — 归一化纯清理（不追加端点，v0.25.5 拆出），供 `/models` 等其他端点拼接复用（hotnews fetchModels、index.html「获取模型列表」）
- `isReasoningModel(model)` — 匹配 `reasoner|reasoning|thinking|qwq|kimi-k3|deepseek-v4|o1/o3/o4`；命中则省略 `temperature`/`max_tokens`，且 400 报错含 temperature 时自动去参重试一次。v0.25.5 起全模块统一接入；background.js/content.js 内联了 `lfIsReasoningModel` 副本（SW 无 window.AiService），**扩列正则时需同步两处内联副本**
- `parseNotes(text, mode)` — AI 解析：经典模式（任务抽取）
- `analyzeContent(text, opts)` — AI 解析：分析模式（结构化总结，含邮件 playbook）
- `generatePrompt(text)` — AI 提示词生成
- `extractPromptBody(fullText)` — 从 AI 输出中提取纯提示词正文
- `onRecordSync(key, cb)` — 跨端记录同步监听（v0.25.2）
- `loadState(key)` / `saveState(key, value)` — 页面状态双通道持久化（扩展 chrome.storage.local / 网页 localStorage）
- `createTodos(tasks)` — 把 AI 解析出的任务写入待办（`todo_items`，P0/P1→high、P3→low）

### 3.8 页面 UI 精修层架构（v0.20.0，⚠️ v0.21.0 已被单一连贯样式层取代）

> **v0.21.0 变更**：todolist（两份）/ english_learning（两份）的「基础层 + UI 精修层 v1/v2 覆盖块」架构已废弃——三个页面的 `<style>` 全部重写为**单一连贯样式层**（变量直接取自 theme.css 全局主题变量），sidepanel.css 同样重写为单层（`--sp-*` 全量映射主题变量）。**修改这些页面样式时直接改 `<style>` 内对应规则即可，不再存在覆盖层级问题。** 以下 v0.20.0 记录仅作历史参考。

v0.20.0 对 workreport / todolist / english_learning / sidepanel 的视觉重构采用**「追加覆盖层」**方式实现：在各页面 `<style>` 末尾（或 sidepanel.css 末尾）追加了标记为 **`UI 精修层（v0.19.9）`** 与 **`UI 精修层 v2`** 的覆盖样式块。

- **workreport**（两份）：精修层把 `btn-save/btn-record` 等从绿色硬渐变改为 `--btn-gradient`，`.header h1` 用 `--header-gradient` 渐变文字，lang-bar/summary-section 主色底
- **todolist**（两份）：v1 层改配色/hover/任务项卡片化；v2 层加双层阴影、进度环发光+渐变百分比、空状态渐变 emoji、滚动条主题化，并新增 `@media (max-width: 900px/480px)` 响应式（窄容器侧栏折行——Side Panel 适配的关键）
- **english_learning**（两份）：v1 层把 `--el-accent*` / `--el-gradient-accent` 从橙黄映射到主题主色；v2 层把 `--el-bg/surface/text/border` 全部桥接到全局主题变量，`--el-gradient-header` 改为主色光晕带，`.el-header-title` 改 28px 渐变文字（替代 36px 白字深色横幅）
- **sidepanel.css**：v1 层映射 `--sp-primary` 到全局主题、header 渐变细线/渐变 logo；v2 层修复 tab 溢出（`sp-tab` 恢复竖排——7 个 tab 横排在 ~350px 边栏会溢出）+ active 渐变胶囊 + header 氛围光

⚠️ **修改这些页面样式时的规则（v0.21.0 起）**：
1. todolist / english_learning / sidepanel 已是单一连贯样式层，直接改对应规则即可；workreport 仍保留 v0.20 覆盖层结构（改覆盖层优先）
2. 页面引用了大量全局主题变量（`--primary`/`--btn-gradient`/`--header-gradient` 等），配色调整优先改 `theme.css` 主题块
3. 根目录与 `chrome_extension/` 的页面副本必须同步修改：todolist 保留 2 处 CSP 差异（扩展版 Google Fonts 字体行 `media="print" id="gfAsync"` 异步加载 + `todolist.js` 头部 5 行字体启用 prelude；v0.34.0 起新版已无任何 inline onclick），english_learning 保留 2 处差异（扩展版字体异步 + 外部 JS 引用，根目录为内联 JS）
4. english_learning 根目录版的内联 JS = `chrome_extension/english_learning.js` 内容逐字一致（v0.21.0 消除分叉），改动任一侧需同步另一侧

### 3.9 记录全端双向同步体系（原「热点雷达」章节，模块已于 v0.29.0 移除）
> 热点雷达模块（hotnews.html/js、Tavily 检索链、hn_cards/hn_tavily_key 同步键、Side Panel「热点」Tab、Popup 入口）在 v0.29.0 整体下线；本节编号保留，内容改为纯记录同步体系说明（该机制与模块无关，全站仍在用）。

- **记录全端双向同步（v0.25.0）**：映射表 `RECORD_SYNC_KEYS` 在 background.js（chrome.storage 键 ↔ 网页 localStorage 键，覆盖 td_/wr_ 前缀及 popup 的 history/draft 命名差异）。网页适配器写入后 postMessage `save-record` → content.js → background 写 chrome.storage；扩展写入 → background onChanged 广播 `linguaflow:syncRecord` → 各标签页 content.js 写对应 localStorage → 页面既有 storage 监听自动刷新。**新增需同步的记录：在映射表加一行 + 适配器写入处加一条 postMessage 即可**；content.js 启动拉取（CS→LS）与 data-sync.js `applyState` 恢复归一化（LS→CS）两处映射表自 v0.50.1 起也从 RECORD_SYNC_KEYS 派生，**三处必须同步改**（v0.50.0 及之前 content.js 误用网页键名直读 chrome.storage，8 个映射键的启动拉取从未生效——见 §3.22）。实时刷新仅覆盖已有 storage 监听的页面（任务清单/智能翻译历史），其余模块为落盘同步（刷新可见）。
- **v0.45.0 修复的三个同步断点（重要 ⚠️，三者叠加导致"网页与扩展历史不同步"）**：
  1. **`manifest.content_scripts` 缺 `all_frames`** → 内容脚本只注入顶层帧，而 index.html 的 7 个工具页全是 iframe，这些页面的记录既不上报也收不到推送。已加 `"all_frames": true`。**⚠️ 改 manifest 后必须在 `chrome://extensions` 重新加载扩展**，否则表现为"改了没生效"。
  2. **`AiService.onRecordSync` 网页分支键名不匹配** → content.js 写的是**映射后的 localStorage 键**（`wr_work_records`/`td_todo_items`），而页面订阅的是原始键（`work_records`），`e.key === key` 永远为 false。已改为同时匹配 `[key, 'wr_'+key, 'td_'+key]`。**新增带前缀的页面时沿用该规则即可，别再改回单键比较。**
  3. **顶层帧收不到自己的 storage 事件** → content.js 与 index.html 同帧，它写 localStorage 不会触发本帧 `storage` 事件；index.html 的翻译历史因此另订阅 `record-sync` postMessage（`AiService.onRecordSync('history', …)`）。iframe 子页则天然能收到跨文档 storage 事件。
  4. **英语学习扩展页启动引导方向反了**：原实现无条件把本页 localStorage 副本 `set` 进 chrome.storage，若网页端在扩展页关闭期间新增了记录，一打开扩展页就用旧副本覆盖回去。已改为**以 chrome.storage 为权威源**：远端有值 → 拉回本地；远端缺键 → 才迁移本地。**同类"启动即上报"引导不要出现在其他页面。**

### 3.10 网页版跨域代理桥（v0.23.0 引入，超时策略 v0.25.4 修订）

无 CORS 头的端点（**阿里云 Token Plan 专属网关**）在网页版会被浏览器拦截。若用户已装本扩展，请求可经 background 转发：
`页面 postMessage → content.js → chrome.runtime → background fetch（host_permissions 免跨域）→ 原路返回`。

- **入口** `AiService.proxyFetch(url, options)`：扩展页面（能读到 `chrome.storage`）直连；网页版先直连，**仅网络层失败才回落到桥**。因此开放 CORS 的端点（DeepSeek / 千问标准 API / 智谱 / 月之暗面，2026-09-03 实测均返回 `Access-Control-Allow-Origin`）**永远不会走桥**——这是「同一份配置换个模型就正常」类反馈的首要排查方向。
- **`bridge-ping` 由 content.js 直接应答，不经过 background**。ping 成功只证明 content script 已注入，**不证明 SW 健康**，排查时别被误导。
- 桥消息发往 `window.top`（content script 默认只注入顶层帧），回包用 `e.source` 定位发起帧，故 index.html 内的 iframe 子页面同样能走桥（v0.23.1）。
- **超时**：`bridgeFetch` 页面侧定时器 v0.25.4 起为 **600 秒**（原 120 秒）。PDF 邮件线程最多发送 6 万字符（`email_summary.js:376`），慢网关非流式生成常超 120 秒，会在正常返回前被误判「桥接请求超时」。
- **流式通道（v0.25.5）**：邮件总结主路径改走 `AiService.proxyFetchStream()`（SSE）。链路：页面 postMessage `bridge-fetch-stream` → content.js **立即回 ack**（旧版 content.js 无此逻辑，页面 5 秒收不到 ack 即判定「通道不支持」并降级非流式）→ `chrome.runtime.connect('linguaflow:proxyFetchStream')` 长端口 → background 流式 fetch、reader 循环逐片 postMessage 回端口 → content.js 以 `e.source` 回传。事件：`ack` / `chunk`（SSE 原始分片，页面侧统一解析）/ `json`（网关忽略 stream 的整包 JSON）/ `http-error` / `end` / `error`；取消经 `bridge-abort` → background AbortController。**空闲超时 180 秒**（STREAM_IDLE_TIMEOUT_MS）取代总超时——流式字节持续流动，慢网关长生成不再被掐断/误判。直连错误带 `_pfStreamPhase`（connect/read）标记：只有 connect 阶段失败才回落桥，read 阶段失败带 `_pfStreamPartial`（已收正文）直接抛给调用方保留部分结果。
- ⚠️ **v0.25.6 起邮件总结改回一次性输出（非流式），流式通道整体休眠**：`proxyFetchStream` 与桥接分片协议保留但无任何模块调用（应需求撤销流式逐行上屏）。若未来重启流式，接入范例可参考 git 历史中 v0.25.5 的 `email_summary.js` summarize()。桥接保活心跳（bridge-ka）仍生效——它保护的是非流式桥接请求。
- ⚠️ **不要再给 background 加 SW 保活**。排查时曾假设 MV3 service worker 在 30 秒空闲后被终止、`sendResponse` 丢失。实测（`tests/bridge-long-request.e2e.mjs`，真实 Chromium + 真实扩展 + 不回 CORS 头的模拟端点）在途 fetch **45s / 300s / 420s** 三档均完整回传、连接未中断——Chrome 会因在途 fetch 维持 SW 存活。该假设已被证伪，保活代码已撤销。
- **划词翻译也走桥（v0.25.10 起）**：content.js 的划词请求原为页面上下文直接 `fetch()`，受所在页面 CSP `connect-src` 限制（MV3 内容脚本 fetch 按页面源处理），严格 CSP 站点上必然「Failed to fetch」而弹窗同配置正常。现改经 `lfSendRuntime({action:'linguaflow:proxyFetch',...})` 由 background 代发；`unwrapProxy` 分层映射应答（桥通道错误 / `{ok,status,text}` / 网络异常 `{ok:false,status:0,error}`）。**扩展内任何新增的页面侧网络请求都应经桥，不要在 content script 直连。**

### 3.11 微信格式转换与剪贴板读取（v0.25.11，v0.46.0 扩至智能翻译）

**微信格式（`markdownToWechat`，共享于 `markdown.js`）**——微信不渲染 Markdown，6 处结果区（智能翻译译文：网页版 `index.html` + 扩展全页 `fullpage.html`；工作报告 / 邮件总结 / AI 解析 / AI 提示词的结果；微信工具的 AI 总结）各有一个「微信格式」按钮，点击后在该页结果下方展开 `<pre class="wechat-result">` 区域并显示转换结果，区域内独立「复制」按钮。

- **实现位置**：`markdown.js`（根目录与 `chrome_extension/` 两份副本逐字节一致）导出 `window.markdownToWechat(md)`。**这是唯一实现，勿再往各模块 JS 里复制**——六个模块 + 扩展副本共用；`workreport.js` 已从本地实现改为调用共享版。
- **转换规则（v0.45.0 重写，目标是"与 `renderMarkdown` 预览同构"）**：块级——标题分级符号 h1 `【】` / h2 `■ ` / h3 `▍ ` / h4+ `▸ `；无序列表 `•`（缩进按层级保留）、任务项 `☑/☐`、有序列表保留编号；`**1. 标题** 详述` 转「1. 标题：详述」；**多行引用转整块 `▎ ` 前缀**（块内 `- `→`• `、序号保留，`> [!warning]` 等 GitHub 告警标注转图标（warning/caution→⚠、note/info→ℹ、tip→💡、important→❗、danger→🚨、success→✅ 等）；水平线 `————————`；**表格转文本表格**：按显示宽度对齐（CJK/全角/emoji 记 2 列，其余 1 列），超 `TABLE_MAX_WIDTH=60` 预算时压缩最宽列（最小 4 列）并把单元格在列内折行，保留表头下的 `─` 分隔线与 `:---:` 对齐；**仅列数 >6 才退回**「▪ 首列值 + 键：值」块（文本表格已不可读）；代码围栏标记丢弃、正文**含缩进原样保留**。行内——`**粗体**` 的 **ASCII 字母/数字转 Unicode 粗体**（`𝗔-𝘇/𝟬-𝟵`，中文无对应字形故仍为普通字重）、斜体/删除线/行内代码去符号保内容、`[文本](url)` 转「文本（url）」。收尾——逐行清理：**表格与代码行只去行尾空格**（保住对齐缩进），普通行才折叠连续空格；收敛空行、去首尾空行、清除 `U+FE0E/U+FE0F/U+200D/U+20E3`。
- ⚠️ **宽度计算与 Unicode 粗体的耦合**：`isWide()` 必须把 SMP 的数学字母（0x1D400–0x1D7FF）算作**窄字符**，否则加粗后的英文单元格会被按 2 列宽计算、表格列全部错位。改 `markdownToWechat` 时同步检查 `strWidth`/`isWide`。
- **emoji 兼容（关键）**：全程按**字符串级正则**处理，绝不逐字符遍历，避免拆坏四字节代理对；仅清除微信会渲染成方框/分离字符的隐藏字符——变体选择符 `U+FE0E/U+FE0F`、零宽连接符 `U+200D`、键帽包围符 `U+20E3`。标准 emoji（`📋 🔑 📝 ✅` 等）原样保留。
- **数据来源各页不同**：workreport/email_summary 读 DOM 上的 `dataset.rawText`；ai_parse 读 `currentSummaryMd`；ai_prompts 读 `currentResultMd`；智能翻译两页（index/fullpage）读译文容器的 `outputText.dataset.text`（与复制/草稿/历史保存同一来源，译文为 Markdown 源文本，非渲染后 DOM）。生成新结果或加载历史时调用各页的 `resetWechatSection()` 清空并隐藏区域，避免展示过期转换。
- **智能翻译两页的接入差异（v0.46.0）**：函数命名为 `convertResultToWechat` / `copyResultWechat` / `resetWechatSection`（页面已有同名模块故改名）；`index.html` 按钮用内联 `onclick`，`fullpage.js` 按钮按 id 绑定（`#wechatFormatBtn` / `#copyWechatBtn`）。陈旧保护挂了 5 个钩子：`renderResult()`（新结果/历史回填）、`doTranslate()` 起始、译文 `input` 监听、`clearSource()`、草稿恢复——译文内容一变即隐藏区块。区块放在翻译卡片内 translate-bar 之后（`border-top` 分区延续卡片语言），样式用主题变量自适应深浅色。
- ⚠️ **新增支持该功能的页面时**：在结果按钮行加 `#wechatFormatBtn`、结果下方加 `#wechatSection`（含 `#copyWechatBtn` / `#wechatResult`）、样式块按各页 `<style>` 约定复制 `.wechat-*` 规则，JS 侧复用 `convertToWechat` / `copyWechat` / `resetWechatSection` 三个函数模式并调用 `window.markdownToWechat`。

**剪贴板读取（v0.25.11，避免重复授权弹窗）**——`navigator.clipboard.readText()` 受权限门控，`file://` 页面属不透明来源、浏览器**不保留**其授权，故每次调用都弹授权框。

- **扩展页**（弹窗 / 全屏页 / 侧边栏）：manifest 新增 `clipboardRead` 权限（⚠️ 新增权限后必须在 `chrome://extensions` 重新加载）；`fullpage.js` 用 `readClipboardText()`——隐藏 textarea + `document.execCommand('paste')` 优先，失败回退 `readText()`。
- **网页版**：不直接调用 `readText()`。先经 `content.js` 新增的 `read-clipboard` 桥（页面 postMessage → content script 用扩展权限 `execCommand('paste')` 代读 → `e.source` 回包 `{type:'clipboard-text', requestId, text|error}`），**一键粘贴且不弹框**；桥不可用（无扩展/扩展未获文件访问权）时，仅当 `navigator.permissions.query({name:'clipboard-read'})` 已为 `granted` 才直接读取，否则聚焦输入框并提示按 `Ctrl+V`——**任何路径都不主动触发授权对话框**。桥的超时 400ms。
- **注意**：`execCommand('paste')` 依赖扩展的 `clipboardRead` 权限，这是该权限的官方用途；content script 能以此读页面剪贴板已在真实浏览器实测通过（含 4 字节 emoji）。

### 3.12 微信工具（原微信定时消息）· 本机服务架构（v0.26.0 引入，v0.27.0 换引擎，v0.28.0 加总结）

**形态**：第 8 个模块「微信工具」（v0.26.0 引入时名「微信定时消息」，v0.29.0 更名）= 管理页 `wechat_schedule.html/js`（两副本，仅字体加载差异）+ 本机 Python 服务 `wechat_scheduler/`。**这是项目第一个带后端的模块**，但后端刻意做成「用户自己电脑上的一条命令」，项目本身仍是免安装前端。

- **发送引擎来源（重要）**：v0.27.0 起默认通道 `psauto` **移植自用户真机打磨的 wxtimer 项目**（`I:\claude_code\wechat`）——`scripts/WeChatAuto.ps1` 以字节级复制为底（UTF-8+BOM+CRLF，勿用 UTF-8/LF 工具重写），**已带本地补丁（与上游分歧）**：wxtimer 原版 `Get-WindowCandidate` 用 `IsWindowVisible` 一票否决，而微信 4.x 关窗缩托盘是 `SW_HIDE`（不可见），导致「托盘自动唤回」承诺对 4.x 失效（code 10 死循环）。补丁在 `Find-WeChatWindow` 尾部加 Win32 兜底：`FindWindow(类名,'微信')` 精确匹配（失败再 `FindWindow(cls,null)`+`GetWindowTextW` 校验标题），`AutomationElement::FromHandle` 包成 UIA 元素交给既有 `Restore-WeChatWindow`（SW_RESTORE 实测可还原托盘窗）。上游修复合入后可整文件回退。Python↔PS 用 `ps_driver.py` 的 UTF-8 JSON 作业文件桥接（命令行不传文本，绕开中文编码坑）。驱动安全层：哨兵式剪贴板回读校验、前台断言、锁屏/登录窗识别、首次发送 8 秒倒计时、绝不按 Esc（会把微信关进托盘）。退出码表见 `ps_driver.CODE_TEXT` / README §四。
- **通道与边界（重要 ⚠️）**：`wx_sender.py` 统一协议 `status()/contacts()/send(task, content)`（**task 是完整 dict**：receiver/files/options/sent_count），三实现：`PsAutoSender`（默认，零依赖）、`WechatAutoSender`（`--sender wechatauto`，可选增强：读微信本地库提供联系人列表；社区项目）、`MockSender`（`--mock`）。非官方自动化有风控风险，页面首次保存强制勾选确认（`ws_risk_ack`）。微信 4.x 界面自绘**无法核对会话标题**——唯一前缀备注名（如 `定-妈妈`）是硬约定，同时避开搜索下拉「搜一搜」抢回车坑。消息只能由登录中的微信发出：关机/锁屏/无窗口期间不发送。
- **调度语义（v0.27.0 对齐 wxtimer）**：补发窗口 `catch_up_minutes`（默认 240，options 可调）——超窗**放弃留痕**不轰炸；周期任务整段停机只补最近 1 次；同一计划点连败 `MAX_RETRY_PER_SLOT=5` 次放弃推进；once 发完/放弃即停用；滞后 >90s 才加「【补发】」前缀。发送经 `data/.send.lock`（msvcrt 非阻塞锁）互斥；`sent_count` 字段控制首次倒计时。
- **五种调度**：`schedule = {type: once|daily|weekly|monthly|yearly}`——weekly `weekdays[1..7]`(1=周一)；monthly `day 1..31` + `clamp`（当月无此日提前月末/跳过）；yearly `date "MM-DD"`（2-29 只在闰年）。纯函数在 `scheduler_logic.py`，时间字符串 `fmt_dt` **秒级精度**（分钟截断会让带秒的 once 提前触发——已踩坑）。内容占位符 `{target}{date}{time}{note}` 在触发时刻渲染（server.render_content，不用 str.format）。`files` 附件路径列表（相对路径按服务目录解析，发送前存在性校验）。
- **服务（`server.py`，纯标准库）**：`ThreadingHTTPServer` 承担 ① REST API（`/api/status|doctor|probe|contacts|tasks|history` + `tasks/<id>/run|dryrun`，CORS `*`，可选 `--token`）② 秒级调度线程（通道未就绪**跳过不消耗触发时刻**）③ 静态托管项目根目录。**勿引入任何第三方依赖**（wechatauto-replica 也只作可选通道，惰性 import）。
- **前端约定**：`ws_api_base`/`ws_api_token` 双写（扩展 chrome.storage.local / 网页 localStorage）；基址默认 http(s) 访问取 `location.origin`（手机零配置）否则 `http://127.0.0.1:8765`；15s 轮询。**任务数据在服务端，不走 RECORD_SYNC_KEYS/content.js 桥**。接收人允许纯名称（`receiver.wxid` 可空，psauto 按 name 搜索）；联系人下拉仅在装了 wechatauto-replica 时可用，否则手填。
- **验证**：`tests/test_scheduler_logic.py`（含 monthly/yearly/clamp/闰年）+ `tests/test_wx_reader_clean.py`（XML 清洗 5 项，含真机双重转义样本）+ `tests/wx-scheduler-mock.e2e.mjs`（**31 项**：CRUD/到点触发/手动/窗口内补发/超窗放弃/演练拒绝/合法 start&end 不 400/静态托管/路径穿越/历史删除/总结 CRUD）。真机（微信 4.1.13.65 + pyenv-win 3.12.9）已全部闭环：doctor、托盘唤回、真实发送、群聊读取（XML 噪音清零）、假 AI 端点跑通总结→微信格式→复制全链。
- ⚠️ **编码维护约定**：`start_wx_scheduler.bat` 必须 **GBK+CRLF**（cmd 按 ANSI 码页解析，UTF-8/LF 错位——`echo` 变 `cho`）；`scripts/WeChatAuto.ps1` 必须 **UTF-8+BOM+CRLF**（PS 5.1 无 BOM 中文注释乱码报错）。两者都别用 UTF-8/LF 工具顺手重写。bat 的 Python 探测链：`py -3`/`python`（排除 Store 桩 exit 49）→ pyenv `version` 全局 → `versions\*` 扫描 → `%LOCALAPPDATA%\Programs\Python\Python3*`。**findstr 坑**：`/R "a b"` 空格会拆成 OR 模式（端口检测恒误报），必须 `/C:"..."` 字面量或两段管道。⚠️ **`chrome_extension/` 目录内禁止出现下划线开头文件**（Chrome 加载解压缩扩展直接报错，`_locales`/`_metadata` 除外）——对 `native_host_launcher.py` 跑 `py_compile` 会生成 `__pycache__`，编译检查后务必删除（已入 .gitignore 但加载看的是磁盘实况）。
- **聊天记录 AI 总结（v0.28.0）**：`wx_reader.py` 经 wechatauto-replica `WeChatDB`（单例 + 锁，首次密钥提取 ~20s）本地解密读消息，`GET /api/messages?target&start&end` 按时间窗口过滤（target 支持 wxid 直用/名称 `search_contact` 唯一匹配；未装依赖返回 502 可行动错误，页面降级手输名称）。**引用/卡片消息的协议 XML 由 `clean_content()` 清洗**：`_deep_unescape`（真机存在双重转义）+ 迭代提取 `<title>/<content>` 语义文本（≤3 层），纯噪音丢弃、无文本给 `[类型]` 占位（单测 `tests/test_wx_reader_clean.py`）。AI 调用在**页面端**走共享 `AiService.chat`（服务不存 API Key），语料 60k 预算保首尾；**输出语言**下拉复用 `AiService.OUTPUT_LANGS`（10 语种，同工作报告），选择持久化 `ws_sum_lang`；「清除」按钮重置本次读取/结果/预览（`clearSummary`）。总结记录存 `data/summaries.json`（POST/GET/DELETE `/api/summaries`，上限 100，多端一致）；发送历史同版加 `id` 迁移 + `DELETE /api/history/<id>` / `DELETE /api/history`。联系人列表带 localStorage 缓存 `ws_contacts_cache`（10 分钟，聚焦空列表即时触发拉取）。**下载**：「下载 Markdown」导出原始 md；「下载 HTML」由 `buildHtmlReport` 用共享 `renderMarkdown` 渲染（支持任务表格——workreport 本地 `markdownToHtml` 不支持表格，勿复用），独立文档含会话/时间范围/条数元信息头，文件名 `wx-summary-<会话>-<时间戳>`。模块 UI 更名「微信工具」（内部 id `wxschedule`、文件名不变）。
- **部署/自启/故障排查**：见 `wechat_scheduler/README.md` 与 `USAGE.md`（含 `schtasks` 开机自启、坐标校准 §4.2、退出码表）。

### 3.13 数据与云同步 + 服务自启（v0.29.0）

**需求共识（与用户逐条确认）**：所有数据本地存储；服务作为枢纽镜像到 **Google Drive 桌面客户端的本地同步文件夹**（非 API/OAuth）；**自动备份 + 手动恢复**；「导入本地」= 选已导出的 JSON 文件；**备份包永不包含 API Key 与服务口令**（用户明确选最安全档）。

- **`sync.py` SyncHub**：`data/settings.json`（drive_path/auto_backup/last_backup_*）+ `data/browser_state.json`（页面推送的浏览器数据）。备份包 = `browser_state` + `wechat{tasks,history,summaries}`，写 `<drive>/LinguaFlow/latest.json` + 当日快照 `backup-YYYY-MM-DD.json`（保留 14 份，`_prune`）。自动备份经 `schedule_backup` 去抖 5s，挂在所有数据变更点（record/任务 CRUD/总结/历史删除/browser-data/restore）。
- **脱密双保险**：`strip_secrets`——整键剔除 `ws_api_token`/`hn_tavily_key`（遗留），`translate_config`/`config` 对象内 `apiKey` 置空（字符串形态自动往返）。客户端 `data-sync.js` 推送前也剥一遍。**e2e 有「备份文件 grep 不到明文密钥」断言，改脱密逻辑必须保过它。**
- **`data-sync.js`**：注入 16 个页面（含扩展副本与 fullpage；popup/sidepanel 宿主不注入防重复）。收集 localStorage 全量 +（扩展环境）chrome.storage.local，脱密后 POST `/api/browser-data`。触发=加载后 4s / storage 事件去抖 / 60s 心跳；服务不可达完全静默（2.5s 超时 ping + 30s 可用性缓存）。`LinguaFlowDataSync.applyState` 供恢复流程写回双存储后 reload。
- **恢复流**：`POST /api/restore {name}`（Drive 快照）或 `{bundle}`（上传文件）→ 服务替换 tasks/history/summaries + browser_state → 返回 browser_state 给页面 `applyState` + 2s 后 reload。恢复入口全部带 confirm。
- **开机自启（A 必选）**：`POST /api/autostart {enable}`——服务用 `sys.executable` 生成 `launch_hidden.vbs`（**GBK+CRLF**，vbs 不认 UTF-8 中文）+ `schtasks /SC ONLOGON`；查询用 `schtasks /Query`。⚠️ vbs 生成两坑：① `ws.Run` 不解析 `>>` 重定向，必须 `ws.Run "cmd /c ""<py>"" server.py >> log 2>&1", 0, False`；② VBS 引号用双写转义，结构错了 wscript 静默失败（任务显示已注册但永不拉起）。
- **目录选择用页面内嵌浏览器，不用原生对话框**：`GET /api/listdir?path=`（空=盘符；仅目录名，`abspath` 归一化，隐藏 `$`/`.` 前缀目录）+ 管理页「浏览…」展开下钻列表「选用此目录」回填。曾用 PowerShell FolderBrowserDialog 原生弹框，但**服务由 agent/非交互父进程拉起时子进程继承非交互窗口站，对话框创建了却不可见**（用户侧表现为点了没反应），且 DriveFS 客户端配置库（root_preference_sqlite.db roots 表）在本机为空不可依赖——原生方案已整体移除。
- **一键拉起（B 可选）**：`chrome_extension/native_host_launcher.py`（stdio 协议：探测 8765 → 未监听则 `DETACHED_PROCESS` 拉起 server.py 并等端口就绪）+ `install_native_host_win.bat <扩展ID>`（生成 manifest + 写 HKCU 注册表）。链路：页面 `start-scheduler` → content.js → background `sendNativeMessage`。仅扩展浏览器可用，页面按钮按 `isExtension` 显隐。
- **API 面**：`GET/PUT /api/settings`、`POST /api/backup`、`GET /api/backup/status|snapshot`、`POST/GET /api/browser-data`、`POST /api/restore`、`GET/POST /api/autostart`（全部走既有 CORS + token 门）。
- **验证**：e2e 扩至 **44 项**（路径校验/脱密/落盘/零泄露/删任务后恢复/快照列表/autostart 查询）。

### 3.14 跨平台化（v0.30.0）

**需求共识**：用户希望微信工具在 Windows/macOS/Linux 均可用（微信可跨系统登录），且要求跨平台总结；经逐条确认——发送驱动接受"mac/linux 实验性需真机验证"，总结因仅 Windows 有解密方案，跨平台靠"结果同步查看 + 局域网访问主力机服务"满足。

- **服务本体跨平台**：`server.py` 纯标准库天然可移植；`SendLock` 双实现（Windows `msvcrt.locking` / POSIX `fcntl.flock`，`HERE/data/.send.lock`）；`/api/status` 增 `platform`(sys.platform) + `reader_available`(仅 win/cygwin/msys)。
- **发送通道按 OS 选默认**（`wx_sender.default_sender()`）：win→`psauto`(已验证)、darwin→`macauto`、linux→`linuxauto`。`--sender` 五选。
  - `mac_sender.py`（osascript + System Events）：`tell application "WeChat" to activate` → Cmd+F 搜索 → 粘贴名 → Return → 哨兵剪贴板回读校验（`the clipboard` 往返）→ 粘贴正文 → Return(key code 36)。需辅助功能+自动化授权。
  - `linux_sender.py`（xdotool）：`search --class wechat|weixin` → `windowactivate` → `key ctrl+f` → `type`（自带 Unicode）→ Return。**Wayland 原生窗口 xdotool 注入不了**（需 ydotool/uinput，未内置），仅 X11/XWayland 可用。
  - ⚠️ 两者**均未经真机验证**（开发在 Windows）：窗口类名、快捷键、mac 进程名 "WeChat" vs "微信" 等需用户实测调参；`contacts()` 在非 win 直接抛可行动错误（无库读取方案）。
- **`wx_reader` 平台守卫**：`_get_db()` 非 win 抛 ReaderError，指引"Windows 主力机总结 + Drive 同步查看 / 局域网访问主力机服务"，不再盲目 import 失败。
- **启动脚本**：新增 `start_wx_scheduler.sh`（mac/linux，定位 python3 + 端口检查 + 日志）；bat 仍 Windows。`autostart_enable/disable/status` 按 `_os()` 分派：win=schtasks+vbs(GBK+CRLF)、mac=launchd plist(`~/Library/LaunchAgents/com.linguaflow.wxscheduler.plist`)、linux=systemd user unit(`~/.config/systemd/user/linguaflow-wxscheduler.service`, WantedBy=default.target)。
- **云同步状态 chip**：`data-sync.js` 在非 wechat_schedule 页注入左下角「☁」胶囊（`#lfSyncChip`），显示 已同步时间/未配置 Drive/服务未启动，点击跳 wechat_schedule.html，60s 刷新。六大模块数据本在备份包内，至此状态可见。
- **Linux Drive 边界**：无官方客户端 → 同步以 Win/Mac 为主；Linux 建议局域网访问主力机服务（用户确认此方案）。
- **验证**：全模块 py_compile/node --check 通过；Windows 端功能回归不变（e2e 44 项绿）；mac/linux 驱动待用户对应设备实测。

### 3.15 全模块云同步抽屉（v0.31.0）

- **`cloud-sync.js`**：自包含右侧滑出抽屉（fixed 定位，不依赖宿主 DOM），把微信工具页的云同步控制搬到**每个模块页**——`data-sync.js` 注入的「☁」胶囊点击调 `LfCloudSync.toggle()`（无组件时回退跳 wechat_schedule.html）。功能：Drive 路径 + 内嵌目录选择弹窗（`/api/listdir`）、自动备份 switch、立即备份、从 Drive 恢复、快照逐个下载/恢复、导入/导出本地 JSON、开机自启（`/api/autostart`）；自带 toast 与 `lfcs-` 前缀样式（用 theme CSS 变量带 fallback）。恢复复用 `LinguaFlowDataSync.applyState` + reload。
- **注入面**：`cloud-sync.js` 加在 `data-sync.js` 之后，覆盖 index + 6 模块页 + 微信工具页（根目录 + 扩展副本；chrome_extension 无 index.html）。**v0.32.0 起微信工具页不再有内联云卡片**——`data-sync.js` 去掉了对 wechat_schedule 的胶囊排除，全页面统一用抽屉；微信页特有的「一键拉起服务」按钮（native host，仅扩展环境显示）从云卡片挪进「定时服务连接」操作行，`wechat_schedule.js` 里云卡片逻辑（bindCloudCard/refreshCloud/loadDir 等 ~200 行）整体删除，仅保留精简版 `bindWake()`。至此云同步 UI 单一来源 = `cloud-sync.js`。
- **验证**：e2e 46 项、逻辑 8、清洗 7 全绿；抽屉 API 面与微信页一致，未新增后端接口。

### 3.16 输入内容保护原则（v0.45.0，⚠️ 产品级约束）

**规则：任何页面的输入内容，只有用户主动删除才允许清空；保存、提交、切换、载入历史、取消操作等一律不得清除。** 新增功能时必须遵守，评审时按此条检查。

- **保存类**：`workreport.js` 保存/更新记录后**不再** `workEditor.clear()`、也不再 `storage.remove(['work_draft'])`；`wechat_schedule.js` 保存定时任务改调 `resetForm(false)`（只退出编辑态、复位标题与按钮，不清字段），显式「重置」按钮走 `resetForm(true)`。
- **取消类**：`workreport.js` `cancelEdit()` 恢复 `_preEditText`（进入编辑前抓取）而非清空；`todolist.js` MD 导入弹层的「取消」与导入成功后都不再 `todoEditor.clear()`（重复导入有 title+date 去重兜底）。
- **覆盖类**：会把历史/记录灌进输入框的入口先 `confirm()`——`index.html`/`fullpage.js`/`popup.js` 的 `loadHistory`、`english_learning.js` 的 `loadHistory`、`workreport.js` 的 `editRecord`。判定条件统一为「当前有非空内容 **且** 与目标内容不同」，相同则不打扰；取消即 return，绝不改动输入。
- **焦点类（易被忽略的丢内容主因）**：中文输入法合成中若输入框失焦，未上屏内容会被浏览器直接丢弃。因此**输入框附近的按钮必须 `mousedown` 时 `preventDefault()`**，点击不抢焦点。已处理：`index.html`（内联 `onmousedown`）、`fullpage.js`、`popup.js`（JS 监听，MV3 禁内联）。
- **允许的主动清空**：各页「清空 / 清空所有 / 清空全部 / 重置 / 删除 / 清除配置」按钮、附件 file input 复位、筛选条件清除。
- **已知例外（待用户确认是否收紧）**：`todolist.js` `openTaskModal()` 每次打开「新建任务」弹层会重置标题/备注——属"新建一条"的常规语义；若要求也保留，改成不清字段即可（代价是易误建重复任务）。

### 3.17 历史区域「勾选 → 导出 MD/HTML」统一模式（v0.45.0）

8 处历史区域（智能翻译网页版 + 扩展全页、工作报告历史总结、英语学习、邮件总结、AI 解析、AI 提示词、微信工具发送历史、微信工具总结记录）统一为同一交互，新增历史区请照抄：

- **UI**：区域标题行放 `<label class="hist-select-all"><input type="checkbox" id="xxxSelectAll">全选</div>` + 两个按钮「导出 MD」「导出 HTML」（class 沿用各页既有按钮样式：`history-clear` / `btn-select-all` / `btn-chip` / `btn-tool` / `btn-mini` / `el-btn-ghost`）；每条历史项首个子元素放 `<input type="checkbox" class="hist-check|history-check|sum-hist-check|el-history-check" data-index|data-id|data-sid="…">`。
- **事件**：列表点击委托里**第一行**加 `if (e.target.closest('.hist-check')) return;`（否则勾选会触发"点击载入"）；重绘列表时把全选框复位为 `false`。
- **导出**：读取 `:checked` → 映射回数据数组 → 每条渲染成 `## 标题（时间 · 语种 · 来源）` + 正文，条目间用 `\n\n---\n\n` 拼接；MD 用 `text/markdown;charset=utf-8`，HTML 用 `AiService.mdToHtml(md, 标题)`（微信工具页用其自带 `buildListHtmlReport`）。下载统一走 `AiService.downloadText`（微信工具页 `triggerDownload`、英语学习页 `downloadFile`）。
- **数据源差异**：workreport/email/ai_prompts 的历史正文本身就是 Markdown（`content`/`result`/`md` 字段）直接拼；**AI 解析的 `mode:'parse'` 历史存的是 tasks 数组**，由 `taskListMarkdown()` 转成「优先级|任务|说明|标签|子步骤」表格；翻译历史由 `text`/`result` 组装；英语学习复用页面既有的 `generateMarkdown(items, date)` / `generateHTML(items, date)`（两者接受任意子集数组）。
- ⚠️ 原先"一键导出全部为 JSON"的按钮已按需求删除（翻译历史 / 工作记录 / 英语学习 / 邮件总结），**不要恢复**；英语学习页原 `exportHistory` 因引用未声明的 `history` 实际导出的是空对象，属既有缺陷，已随之下线。

### 3.18 Git 私有仓库云同步双推 + macOS 兼容（v0.48.0）

**需求共识**：原 Google Drive 文件夹镜像对 macOS 不友好（客户端体验差 + 代码有 Windows 特化）。用户已建 Gitee/GitHub 两个**私有**仓库（`translate_tool_database`），数据双推两处互备。方案 = 保留网盘文件夹镜像机制、新增 git 仓库自动双推通道。

- **通道双模（`sync.py`）**：`drive_path` 指向普通文件夹 = 旧网盘镜像不变；指向 git 克隆目录（`<drive_path>/.git` 存在且 `git_auto` 开，默认开）= 自动启用 git 同步——`write_backup` 落盘后 `git_sync()`：`add -A` → `commit`（作者固定 `-c user.name=LinguaFlow`，消息 `backup <时间> @ <主机名>`）→ `pull --rebase -X theirs`（逐远端尝试取第一个成功者，gitee 优先；冲突**本地新备份胜**；失败先 `rebase --abort` 清残留）→ `push HEAD` 到**全部**远端（逐个推送，各自错误汇总进 `last_git_error`）。git 命令统一走 `_git()`：`cwd=drive_path`、`GIT_TERMINAL_PROMPT=0`+`GCM_INTERACTIVE=never`（禁交互防挂起）、单条 60s 超时；凭据依赖 OS 凭据缓存（Win: GCM / macOS: 钥匙串），settings 不存任何凭据。
- **时机**：手动「立即备份」（`POST /api/backup` → `write_backup(force=True)`）立即推送；自动备份去抖 5s 写盘 + `schedule_git_push()` 再去抖 60s 推送；`_git_pull_loop` 守护线程启动 3s 后首拉、此后每 300s；`read_bundle()`（恢复/下载）前同步一次拉取保证最新。
- **首次接入保护**：`git_adopted`（本机已参与同步）/`git_join_mode` 两个 settings 标志。新机器克隆了含 `latest.json` 的仓库后，任何自动备份（含保存试写 `test:true`）被 `_git_join_check` 阻止并返回 `GIT_JOIN_MSG`——防止页面加载即推的空/默认浏览器数据覆盖云端真实备份；「从云端恢复」（`apply_bundle`）或手动「立即备份」（force）解除。⚠️ 两标志**仅在 `_git_enabled()` 时读写**——普通网盘模式的备份/恢复完全不受影响（e2e 曾因此误伤，已修，新断言覆盖）。
- **云端较新提示（通道无关）**：`remote_info()` 比较云端 `latest.json` 的 `exported_at` 与本机 `last_backup_at`（ISO 字符串字典序比较），`/api/backup/status` 返回 `remote{remote_at, remote_newer}`；git 模式由拉取线程保鲜工作区，网盘模式靠客户端同步。前端「☁」胶囊与抽屉出「云端有更新 · 立即恢复」提示卡（恢复仍带 confirm，不自动覆盖）。
- **跨平台修复**：① `list_dirs()` POSIX 分支（空路径返回 `Path.home()` 子目录，Windows 盘符枚举不变）——修 macOS/Linux「浏览…」完全失效；② `cloud-sync.js` 目录下钻分隔符按路径首字符选 `/` 或 `\`（原硬编码 `\`，Mac 上点进任何文件夹都拼出非法路径）；③ 备份 JSON 与 `.gitattributes` 统一 `newline="\n"` 写盘 + git 模式首次同步自动写入 `.gitattributes`（`* -text` 关闭 EOL 转换），跨平台无 CRLF/LF 抖动。
- **前端**：`cloud-sync.js` v0.32.0 新增「Git 自动同步」卡片（git_repo 时显示：`git_auto` 开关 + 最近推送/错误/接入提示）与「云端有更新」卡；`data-sync.js` v0.30.0 chip 追加 `/api/backup/status` 检查（首次接入/云端有更新 warn 态）；全部 UI/错误文案去「Google Drive」化（「同步文件夹/云端」）；`drive_path` 字段名/备份包格式/快照策略/脱敏红线零改动，旧网盘配置无缝沿用。
- **本机配置（Windows 主力机）**：同步仓库目录 `F:\gitee\translate_tool_database`（初版建于 `F:\LinguaFlowSync`，用户后迁移改名至此；master 分支、凭据已缓存、种子提交仅含 `.gitattributes`）。用户已把 10-16 ~ 10-27 的历史快照（旧 J: 网盘时代）归档进 `LinguaFlow/`，保留策略随之 14 → 365（§4 v0.48.1）。macOS 侧（Mac Mini，主机名 `tresordiedeMac-Mini.local`）已接入并正常推送。⚠️ **两台机器远端必须对称**（都配 `gitee`+`github` 双远端）——曾因 Mac 只推/拉 gitee、Windows 只拉 github 导致互相看不见提交、gitee 领先拒推（non-fast-forward）；恢复步骤：数据最新的一台 `git fetch <gitee-url> master` 确认对方提交 → `git merge -X ours FETCH_HEAD`（冲突以本机数据为准，对方历史保留）→ 重配双远端 → 双推对齐（2026-10-30 实操过一次，三端回到同一 HEAD）。
- **验证**：e2e **47 → 62 项**（接入保护 5：阻止/置位/持续阻止/恢复解除/采纳后备份成功；Git 双推 6：双 bare 远端收 commit、latest.json 可读、git_repo 识别、推送时间记录、无错误；云端较新 3：置位/恢复/回落）。macOS 真机（launchd/钥匙串/POSIX 目录浏览）待实测。

### 3.19 扩展弹窗修复（v0.48.0）

两个用户实测报的 popup 样式缺陷，均只改 `chrome_extension/popup.css`：

- **保存按钮被裁剪**：`.settings-panel.open` 的 `max-height: 380px` 是 3 表单时代定的值；后来加入的「本地页面路径」第 4 个输入框把内容顶到约 398px（实测 scrollHeight 382 + 面板 padding 32），`overflow: hidden` 把末尾的「保存配置」按钮裁到只剩渐变顶边（用户看到的"找不到保存键"）。修：展开态 `max-height: 480px` + 注释写明内容实际高度，防再加字段复发。
- **保存 toast 被主题规则污染成大块**：theme.css lf-verdant 的移动端断点规则 `@media (max-width:768px) { html[data-theme="lf-verdant"] .toast { top:16px; right:16px; left:16px } }`——popup 宽 400px 命中该断点，且主题选择器特异性 (0,2,1) 压过 popup.css 的 `.toast` (0,1,0)，toast 被定位成 top/left/bottom 16px + 收缩宽度 = 占满侧栏全高的绿色大块（保存成功的绿色 toast）。修：popup 自身 toast 选择器全部升为 `#toast`（ID 特异性 1,0,0），永久隔绝任何页面级主题覆盖；popup.js 靠 className 切状态不受影响。
- **验证**：内置浏览器实测——修复前设 lf-verdant + 420px 视口触发保存 toast，实测 194×608px 完整复现用户截图；修复后 217×41px 底部居中、保存按钮完整可见。**教训**：popup 与模块页共享 theme.css，页面级的高特异性主题规则（断点块/主题块）会泄入 popup；**popup 专属组件的基础定位一律用 ID 选择器书写**，class 选择器只配主题变量。

### 3.20 总结模板体系（v0.49.0，工作报告 / AI 解析共用）

模板结构取自用户本机的 **ai-template-kit 技能**（`C:\Users\Administrator\.agents\skills\ai-template-kit\`，专业总结/会议纪要/图表总结/鱼骨图/思维导图五大类），**以提示词形式内嵌**进应用（运行时不读该目录——网页版与扩展必须自包含）。

- **唯一定义点**：`ai-service.js`（根目录 + `chrome_extension/` 两副本，模板部分逐字一致）：
  - `SUMMARY_TEMPLATES` = 8 项 `{id,label,hint}`（exec 一页纸高管摘要 / weekly 五段式周报 / kpt 复盘 KPT / star STAR 成果 / minutes 会议纪要 / chart 图表数据总结 / fishbone 鱼骨图根因分析 / mindmap 思维导图大纲）——**两个页面的下拉选项都从这份清单渲染**；
  - `SUMMARY_TEMPLATE_RULES` = 通用铁律（数字纪律【待补】/ 结论先行 / 结构化 / 一个待办一个 owner / 分歧保留，取自 kit「六条硬规则」），置于每份模板正文前；
  - `SUMMARY_TEMPLATE_PROMPTS` = 各模板结构正文（chart 为文字版图表页，不做真实 SVG 渲染）；
  - `summaryTemplatePrompt(id, langName)`：langName **含「中文」** → 追加「全文使用 X 输出」；否则追加「输出语言（最高优先级）」覆盖段——与 `emailPrompt` 非 中文 输出同一模式（正文里的中文小节名仅为结构模板）。未知 id 返回 `''`（调用方回落默认 prompt）。
  - **新增模板**：`SUMMARY_TEMPLATES` 加一项 + `SUMMARY_TEMPLATE_PROMPTS` 加对应正文即可，两副本都要加（`tests/summary-template.test.mjs` 有双副本一致性断言兜底）。
- **prompt 优先级（`analyzeContent`）**：显式 `opts.template` > `email` 邮件线程 playbook > 默认结构化总结（`analyzePrompt`）。`opts.template` 为空串/缺省 = 原行为。
- **工作报告接入**（`workreport.js`，双副本）：`doSummarize()` 读 `#summaryTemplate` 下拉——`default` 走原有「要点总结」prompt（**一字未改**），其余走 `AiService.summaryTemplatePrompt(tplId, outputLangName)`（outputLangName 来自既有 LANG_NAMES/LANG_NAMES_EN 机制，30 语种照常可用）；用户消息构造不变。选择持久化 `work_config.summaryTemplate`（`applySyncedConfig` 重建 config 时已补 `summaryTemplate` 字段防抹掉）；`saveSummaryResult` 存 `template` 字段，历史条目显示 `getSummaryTemplate().label`。下拉在 `init()` 的 `initTemplateSelect()` 填充——**在 `if (savedConfig)` 块外**，全新安装（无保存配置）也会填充。
- **AI 解析接入**（`ai_parse.js`，双副本逐字一致）：`state.template`（默认 `'auto'`）持久化进 `ai_parse_state`；`#templateWrap` 由 `updateMode()` 控制——**仅分析模式显示**，任务抽取模式隐藏；`runAnalyze` 传 `template: state.template !== 'auto' ? state.template : ''`；历史条目存 `tpl` 并在 meta 里追加模板标签。
- **验证**：`tests/summary-template.test.mjs`（27 项：清单/结构关键词/中英语言规则/未知 id 回落/模板优先于 playbook/双副本一致）；浏览器实测（http://127.0.0.1:8765 静态托管）：两页下拉填充与记忆、任务抽取模式隐藏、真实请求 messages[0] 携带模板 system prompt、总结历史显示模板标签。

### 3.21 重装自动恢复页面记录（v0.50.0）

移除扩展时 Chrome 会清空 `chrome.storage.local`（全部页面记录所在）。本版补上「重装后自动恢复」入口，数据源为既有备份体系（§3.13/§3.18），无需新权限。

- **两条恢复路径**（服务交互与键名归一化逻辑只在 background 维护一份）：
  1. `background.js` `onInstalled`：`details.reason === 'install'` 且 `chrome.storage.local.get(null)` 为空 → `autoRestoreFromLocalService()`：`GET http://127.0.0.1:8765/api/browser-data`（3s 超时；推送态为空再兜底 `GET /api/backup/snapshot?name=latest.json` 取 `bundle.browser_state`）→ `applyRestoredState()` 写回；服务不可达静默跳过。右键菜单创建仍无条件执行。
  2. `data-sync.js` `maybeAutoRestore()`（仅扩展页）：页面加载时本地为空 → `chrome.runtime.sendMessage({action:'linguaflow:autoRestore'})` 交给 background → 回 `restored:true` 后 sessionStorage 守卫 + 800ms 后 `location.reload()`。覆盖「安装时服务未启动，之后开页面再恢复」场景。
- **键名归一化（关键坑）**：服务端 `put_browser_state`（`sync.py`）是**最后推送者胜**（整体替换），备份可能来自网页版推送——键为页面 localStorage 名（`wr_work_records`/`translate_history`/`td_todo_items`/`translate_config`…）。`applyRestoredState` 按 `RECORD_SYNC_KEYS` 逆映射 + `translate_config→config`（config 不在 RECORD_SYNC_KEYS，单独补）把镜像键翻译回扩展本名；两侧同名时保留扩展侧（权威源），不覆盖。值逐键 `JSON.parse`（失败保留原字符串），与 `applyState` 扩展分支一致。
- **恢复提示**：恢复成功写 `lf_restored_info={at,count}`；模块页加载读到该键 → 顶部「☁ 已从本地备份恢复 N 项数据」3 秒淡出并删除该键。两条路径共用此机制。
- **防覆盖红线**：恢复仅在本地存储为空时发生（onInstalled 与页面兜底双重检查）；普通「重新加载」（存储保留）绝不触发；全新安装但服务无数据时静默跳过。备份永不含 API Key（双端脱密红线不变），恢复后需重填。
- **配套**：`data-sync.js` 新增 `chrome.storage.onChanged → schedulePush`（扩展环境）——保存记录 4 秒内推送备份，消除 60s 心跳窗口内记录保存的丢失。

### 3.22 同步回滚三缺陷修复 + 闲置灰屏自愈（v0.50.1）

**事故复盘（2026-11-17）**：用户上午创建的任务清单条目晚上「消失，页面显示更早内容」。经备份仓库 git 历史（每分钟一条快照提交）逐时核对还原时间线：上午任务 10:10-12:51 陆续入库且 15:33 的备份（提交 `d2c28a47`）完好；页面闲置至 **20:08:09/20:08:19 两次「恢复」（服务日志）**，用的备份比 15:33 旧 → 被删的测试任务复活、新任务被抹掉；20:11 起页面心跳推送把回滚态固化进备份。**三个既有缺陷叠加 + 一次手动恢复 = 数据回退**：

1. **content.js 启动拉取键名映射错误（核心，v0.25.3 起即存在）**：`RECORD_LS_KEYS` 用网页键名（`td_todo_items`/`translate_history`/`wr_*` 等 8 个与扩展本名不一致的键）直读 `chrome.storage`——但那里存的是扩展本名（`todo_items`/`history`/`work_records`…），启动拉取对这 8 键**从未生效**，「扩展为权威源」只在页面开着时的实时广播方向成立；页面重开只能读本源旧 localStorage。修复：`RECORD_CS_TO_LS` 映射（CS 名 → localStorage 名），从 `chrome.storage` 读扩展本名、写网页名。**此处也是「恢复后旧值复活」的放大器**：恢复把 `td_todo_items` 等影子键原样写进 chrome.storage，旧 content.js 每次页面加载把它播回各源。
2. **`applyState` 恢复写回无键名归一化**：备份键多为网页名，原样写 chrome.storage → 扩展各模块读不到恢复数据（扩展本名键仍缺）。修复：补 `LS_TO_CS` 映射（与 background `applyRestoredState` 同规则：同名保留扩展侧），恢复后扩展侧同步可用。
3. **恢复确认框无新旧对比**：多机同仓时「云端较新」只代表备份时间新，内容未必新（另一台机器可推来更旧的全量状态）。修复：`cloud-sync.js restore()` 恢复前取 bundle `exported_at` 与 `/api/settings` 的 `last_backup_at` 对比，确认框明示两个时间、备份更旧显式 ⚠。

**闲置灰屏自愈（用户报告「页面闲置一段时间全灰、无 GUI」）**——三层按场景处理，挂 `visibilitychange → visible`：

- ① 标签页被 Chrome 内存节省程序**丢弃**后重画失败整页灰掉 → `document.wasDiscarded` 即 `location.reload()`；
- ② 休眠/锁屏后 **GPU 进程重启**合成失效发灰 → 强制重排触发重画（body `translateZ(0)` 抖动一次，无感知）；
- ③ **扩展被重载/更新**后旧页面上下文失效（`chrome.runtime.getManifest()` 抛错即判失效）→ 扩展页回到前台自动重载新版本；`sidepanel.js` 同款（重载整个侧边栏含全部子页 iframe，iframe 内弹层经同源 `contentDocument` 探测）。
- **防丢草稿红线**：`.modal-overlay.open` / `.lfcs-mask.open`（工具页）或 `.sp-settings.open`（侧边栏）开着时**不自动刷新**，关掉后下一次回到前台自动完成。
- 覆盖面：data-sync.js（根目录 + 扩展两副本）覆盖全部工具页（含网页版与侧边栏 iframe）；sidepanel.js 覆盖侧边栏宿主。popup 生命周期短不加。网页版无 chrome API，③ 天然不触发。

**数据抢救与运维教训（重要）**：

- **备份 git 历史是最终兜底**（每分钟快照 + 双远端）：任何数据事故先 `git log LinguaFlow/latest.json` 对照内容时间线。本次即从提交 `d2c28a47` 抢回上午全部任务。
- 抢救文件 `recover-todo-20261117-1533.json`（项目根目录，已入 .gitignore）：**当前** browser_state 只替换 `td_todo_items`（并补 `todo_items` 供扩展侧）为 15:33 版本、其余键与 wechat 段原样——经 ☁ 抽屉「导入 JSON」恢复；**从扩展版任务清单页执行导入**可同时修复 chrome.storage（网页环境写不到）。含用户浏览器数据（已脱密但属个人内容），**不入库**。
- **多源整包覆盖**：服务端 `put_browser_state` 最后推送者胜，而 127.0.0.1 / 192.168.31.28 / file:// / 扩展页是各自独立 localStorage 源——键名映射修复后各 http 源加载即对齐扩展权威源；**file:// 源若未开「允许访问文件网址」仍是孤岛**（content.js 不注入），勿用它作为数据录入面。
- 排查此类问题先看三处证据：服务日志（恢复/备份事件，无日期需按内容推断）、备份仓库 git log（`git log --format='%h|%ad|%s' LinguaFlow/latest.json`，消息含推送主机名）、`data/browser_state.json`（服务当前态）。

**验证**：node --check 全过；备份仓库 8000+ 提交时间线核对定位回滚点；两副本（根目录/扩展）改动逐字一致。

**复发跟踪（2026-11-22）**：四层增强自愈（v0.50.1 + 工作区未提交的 display 离线重排/唤醒看门狗/丢弃重载强刷）运行后仍现「整页中性灰、无 GUI、手动刷新恢复」。判定为 **Chrome 层面标签页丢弃（内存节省程序）/ 渲染进程死亡**形态，页面侧已无法再防：灰屏时页面 JS 已被终止，`visibilitychange`/`wasDiscarded`/看门狗全部没有执行机会（四层自愈只能在文档存活时生效）；截图纯灰（中性 #3a3a3a 一整片）与 app 任何 DOM 状态（浅色 `#f4f4f7`、深色 `#0F1121`）都对不上，而与 Chrome 丢弃/崩溃占位页一致；Chrome 存在「丢弃标签激活后不自动重载、需手动刷新」的已知缺陷。**处置转为 Chrome 侧**：`chrome://discards` 对工具页逐个关掉 Auto Discardable（file:// 页可用，最精准）或 `chrome://settings/performance` 调整/关闭内存节省程序；若 Discard count=0 仍灰屏 → GPU 合成形态，关硬件加速。数据无虞：灰屏是 Chrome 占位页，localStorage + 60s 心跳未受影响，刷新即恢复（与现象吻合）。

### 3.23 总结模板切换为 scenario-templates 25 套（v0.51.0，工作报告 / 邮件总结 / AI 解析三页共用）

按用户要求：① 工作报告与 AI 解析页删掉默认模板以外全部旧模板（v0.49.0 的 8 套 ai-template-kit：exec/weekly/kpt/star/minutes/chart/fishbone/mindmap，**旧保存的选择因 id 查不到自动回落默认**，无需迁移）；② 三页加入用户本机 **scenario-templates 技能**的 25 套总结模板，生成内容/格式与技能输出一致。

- **模板源**：`C:\Users\Administrator\.agents\skills\scenario-templates\`（`references/scenario-skills.md` 内 25 个 ```text 围栏块 = 可粘贴提示词，末段为共享【输出契约】G-SPEC）。**运行时不读该目录**（网页版与扩展必须自包含），已用脚本逐字提取内嵌：每套 = 专属正文 + 构建时统一拼接的 `SUMMARY_TEMPLATE_GSPEC`（25 块的契约段逐字相同，提取时已校验）。
- **唯一定义点**：`ai-service.js`（根目录 + `chrome_extension/` 两副本，模板部分逐字一致）：
  - `SUMMARY_TEMPLATES` = 25 项 `{id,label,hint,scene}`：M1-M5 会议纪要 / D1-D5 日报周报 / T1-T5 任务提取 / E1-E5 邮件总结 / W1-W5 邮件撰写，id 用技能路由表大写编号（M1…W5），`scene` 供下拉 optgroup 分组；
  - `SUMMARY_TEMPLATE_PROMPTS` = 25 段专属正文（技能提示词去掉末尾契约段的原样文本）；
  - `summaryTemplatePrompt(id, langName)` = 正文 + GSPEC + `# 材料与占位符`（{{...}} 占位符以用户消息材料为准，缺失写【待确认】，禁止占位符原样出现在输出）+ 输出语言规则（含「中文」→「全文使用 X 输出」，否则「最高优先级」覆盖段，与 emailPrompt 同模式）。未知 id 返回 `''`（调用方回落默认 prompt）。
- **三页接入**（下拉均为「默认项 + 5 组 optgroup × 5 套」）：
  - 工作报告（`workreport.js` 双副本）：`default`=默认要点总结（原 prompt 一字未改），其余走 `summaryTemplatePrompt`；持久化 `work_config.summaryTemplate`，历史条目沿用 `getSummaryTemplate().label` 标签。
  - AI 解析（`ai_parse.js` 双副本）：`auto`=原行为（邮件附件自动走 playbook），显式模板优先；持久化 `ai_parse_state.template`。
  - 邮件总结（**本版新增下拉**，`email_summary.html` input-toolbar 内 + `email_summary.js`）：`default`=`SKILL_PROMPT`（邮件线程四段式 + To Do List，原行为不变），其余走 `summaryTemplatePrompt`，用户消息相应改为「严格按系统提示中的模板结构总结」；持久化 `email_summary_config.template`，`applySyncedConfig`/translate_config 兜底两处重建 config 时保留 `template` 字段（同 workreport 先例）。
- **接入方式不变**：`analyzeContent` 优先级仍是显式 template > 邮件 playbook > 默认总结；工作报告/邮件总结直接把 system prompt 换成模板 prompt。
- **导出与预览修复（v0.51.0 用户反馈，两轮）**：模板按 G-SPEC 输出内联 SVG 封面与大量表格，修复前「HTML 导出全是乱的 + SVG 无法显示」。根因：`markdown.js` 的 `renderMarkdown` 全量 HTML 转义（SVG 变源码文本），且三页 HTML 导出各自为政——workreport 本地转换器**不支持表格**、email 本地转换器无代码围栏、ai_parse 用的 `mdToHtml` 无任何 CSS。修复：
  - `markdown.js`（双副本）：`<svg>…</svg>` 块与 ` ```svg `/` ```xml ` 围栏经 `sanitizeSvg` 净化后放行渲染（剔除 `<script>`、`on*` 事件属性、`javascript:` 链接；非 SVG HTML 仍转义，XSS 水位不降）——预览与导出同时受益；
  - `ai-service.js`（双副本）：`mdToHtml` 重构为**与技能生成的交互式纪要同款版式**（用户提供 agent 生成样张后按其升级）——`MD_TO_HTML_CSS`（teal 主色 #0f766e + 浅底 #eef1f5 深字 #1a2332、白卡片、表格 teal 表头/斑马纹/.tablewrap 横滚、`.fig` SVG 图框、`.body pre:has(code.mermaid-src)` 源码块、`@media print` 打印样式）+ `MD_TO_HTML_JS`（逐模块复制 / 全部展开折叠 / 打印按钮 / beforeprint 自动全展开）；`mdSplitSections` 按顶级标题（#/##，**围栏内不切分**）把正文切成 `<details class="mod">` 模块卡：第一个一级标题提取为 `header.top h1` 文档标题，h2 起每段一卡（首卡默认展开、按标题关键词 `MD_SECTION_ICONS` 配图标、「复制本模块」内嵌 `modsrc` markdown 原文）；无标题结构回退单模块；
  - `workreport.js`/`email_summary.js`（双副本）：结果区 HTML 导出统一改走 `AiService.mdToHtml`，删除各自的本地简易转换器（workreport 的 `applyInlineFormatting`/`markdownToHtml`、email 的 `markdownToHtml`）；
  - MD 导出保持技能原样不改（SVG 在 .md 里是源码形态——与技能生成的 .md 一致；VS Code/Typora/Obsidian 可渲染，GitHub 会剥离；图形完整呈现走 HTML 导出）；
  - **时间轴按技能规范渲染（用户反馈「时间轴没有按照 skill 中的定义」，两处根因）**：① 技能调用方式第 3 步「涉及时间轴时加读 references/timeline.md」在内嵌提示词时缺失——G-SPEC 只写「可复制骨架见 references/timeline.md」，模型拿不到骨架，只能输出普通表格；② 渲染端除 SVG 外全转义，即使模型输出骨架 HTML 也显示为源码。修复：`ai-service.js` 新增 `TIMELINE_TEMPLATE_IDS`（M1/M2/M3/M4/D2/D4/T3/E2，输出模块含时间轴）+ `TIMELINE_SPEC`（timeline.md 语义规则 6 条 + 事件轴/任务轴两套骨架逐字内嵌，样式 A 浅色正序/样式 B 深色倒序），`summaryTemplatePrompt` 对这些模板追加；`markdown.js` 放行 `<style>`/`<div>` 块（`sanitizeHtmlFragment` 净化：剔 `<script>`/HTML 注释/on* 事件/javascript: 链接）+ `scopeCss` 把骨架样式选择器加 `.md-embed` 前缀作用域化（防骨架样式泄漏影响页面其余部分），整块包 `<div class="md-embed">`，` ```html ` 围栏内含 `class="tl-` 的骨架同样放行，独立 HTML 注释静默跳过——预览与导出均按技能定义渲染（彩点竖线/日期胶囊/深色任务卡/P2 徽章/划线灰淡/active 蓝描边）。
  - **Mermaid 图离线渲染（用户反馈「思维导图/flow chart 无法显示」+「导出不够美观」）**：G-SPEC 让模型输出 ` ```mermaid `，此前只显示源码（agent 版是 Hermes 自算 SVG 等效图）。打包 **mermaid 10.9.1 UMD**（`mermaid.min.js` 3.3MB，根目录 + `chrome_extension/`，与 pdf.min.js 同模式）：
    - `ai-service.js` 新增 `getMermaidLib()`（缓存 fetch：扩展 getURL → 同目录 → jsdelivr/unpkg CDN 兜底，>50KB 校验防 404 页）、`mdToHtmlAsync(md,title)`（doc 含 mermaid-src 块时把每块换成 `<div class="mmd"><pre class="mermaid">源码</pre><details class="mmd-src">折叠源码</details></div>` 并在 `</body>` 前内嵌整库 + `mermaid.initialize({theme:'base',securityLevel:'strict',suppressErrors:true,themeVariables:{teal 配置}})` + `mermaid.run`；**必须函数替换** `doc.replace('</body>', function(){return init;})` —— 字符串替换会被库内 `$'`/`$&` 序列按 replace 模式展开，导致文档截断/DOM 重组（实测教训））、`enhanceMermaid(container)`（应用内预览增强：`<script src>` 加载打包库——MV3 CSP 禁 eval，src 方式两端安全——把 `code.mermaid-src, code.lang-mermaid` 替换为 `pre.mermaid` 渲染；renderMarkdown 输出 lang-mermaid，mdToHtml 管线输出 mermaid-src，两者都匹配）；
    - 早退检查用完整标签 `<pre><code class="mermaid-src">`（CSS 文本里的 `:has(code.mermaid-src)` 片段会误匹配类名）；
    - 三页导出全部改 async：workreport `downloadSummary`/`exportSelectedSummaries`、email `downloadSummary`/`exportSelectedHistory`、ai_parse `downloadHtmlBtn`/`exportSelectedHistory`；预览调用点：workreport `typeText`+历史点击、email `showResult`、ai_parse `showSummary`；
    - 导出壳美化：header 顶部 teal 渐变色条（`::before`）+ 日期/来源 `.pill` 胶囊（打印隐藏）、`summary .ico` 底色芯片、`details.mod` hover/[open] 描边、`.mmd` 图卡与 `.mmd-src` 打印隐藏；
    - **宽图防挤压（用户反馈「时间图挤在一起」）**：mermaid 默认 `useMaxWidth:true` 会给 SVG 设 `max-width:100%`，timeline/甘特等宽图被等比缩小后轴标签/事件文字全部重叠——`MERMAID_THEME` 对 flowchart/timeline/mindmap/gantt/sequence/class/er/journey/quadrantChart/gitGraph/requirement/c4 全部设 `useMaxWidth:false`（自然尺寸输出），`.mmd` 图卡 `overflow-x:auto` 横滚、`pre.mermaid{width:max-content;margin:0 auto}`（窄图居中、宽图随内容伸展；**不能用 flex center**——溢出时左侧被裁无法滚到）；`enhanceMermaid` 把 `pre.mermaid` 包进同款 `.mmd` 容器并注入同规则 CSS（预览与导出行为一致）；
    - 含 mermaid 块的导出约 +3.3MB（内嵌库），无图导出与之前一致。
  - **版式验证**：从用户提供的 agent 生成纪要 HTML 的 `modsrc` 反提取原始 markdown（12 模块）+ 把 agent 内联的 8 个 SVG 回填到图片引用位 → 走本管线重新导出 → 浏览器截图与 agent 原版对比：header 大标题卡/工具栏/模块折叠卡/teal 表格/封面 SVG 图框效果一致；注入两套时间轴骨架与 mermaid 思维导图/流程图实测预览与导出渲染（截图验证：mindmap 彩色分支树、flowchart 决策菱形、时间轴两样式）。
- **验证**：`tests/summary-template.test.mjs` 重写为 89 项断言（25 套清单与 id 集合 / 五组各 5 套 / 旧 8 id 已移除 / 每套专属正文关键词 + 契约仅拼接一次 + 中英语言规则 / analyzeContent 优先级 / 双副本一致）全绿 + 新增 `tests/markdown-export.test.mjs` 22 项全绿（SVG 放行/净化/转义不回归/表格任务列表引用/mdToHtml 壳/双副本一致）+ 既有测试套全绿；浏览器实测（python http.server 静态托管）：三页下拉分组渲染 26 项、邮件页选 W3 持久化、工作报告页旧 id `exec` 回落 default、选 M2 正常持久化、预览 SVG 封面渲染为真实图形、导出 HTML 打开即技能规范效果（截图验证）；内嵌提示词与技能原文逐字比对一致。

### 3.24 附件统一处理：150MB 上限 + 三页多文件附件/清空输入补齐（v0.51.1，工作报告 / 邮件总结 / AI 解析）

按用户需求「三页支持文本输入 + 附件（最大 150MB，多文件）+ 输入内容清除按键」补齐差口。三页统一规则：**任何附件 >150MB 拒绝并提示拆分**；PDF 走 pdf.js 本地提取（500 页 / 12 万字符预算自动提前终止）；文本类 ≤10MB 全文载入、10MB～150MB 读后截取首尾载入（编辑器不适合塞 150MB 原文；email 页发送前 autoTruncate 6 万字符兜底不变）。

- **共享助手**：`ai-service.js`（双副本，附件段逐字一致，新增导出）——`MAX_ATTACHMENT_BYTES`（150MB）+ `checkAttachment(file)`（超限返回可直接 toast 的文案）/ `extractPdfText(buffer, onProgress)`（**自 email_summary.js 原样上移**，showToast 改 onProgress 回调，页面各自接进度提示）/ `truncateLargeText(text, budget)`（首 60% + 尾 40%，中间标注省略与字符数）/ `readAttachmentText(file)`（≤10MB 全文，>10MB 截到 12 万字符预算，与 PDF 预算一致）/ `readAttachmentBuffer(file, onProgress)`（PDF 提取前读 ArrayBuffer，带读取进度回调——150MB 级文件读取耗时，避免误以为卡死）。
- **多文件附件（三页统一）**：工作报告与邮件总结 fileInput 加 `multiple`（AI 解析原有）；change 处理循环逐个文件：checkAttachment 超限 → toast 跳过不中断；PDF 提取为空 → 跳过并提示需 OCR；全部成功后一次性 `applyLoadedFiles` 载入；toast 单文件保持「已读取文件：X」、多文件「已加载 N 个附件」（有跳过时补「已载入 N 个，跳过 M 个」）。
- **附件清单模式（v0.52.0 用户交互调整，对齐 voice transcription 项目 AI 总结页样式）**：三页的附件内容**不再 setMarkdown 灌入输入框**，改为 `loadedFiles` 会话态数组（条目 `{name, size, content, isEmail?, status: 'extracting'|'done'|'error', stage, error}`）+ 输入区下方**纵向卡片清单**（`.file-list#fileList` 移出工具栏置于编辑器上方；`.file-item` 行卡片：`.fi-main`（`.fi-name` 文件名 escapeHtml + `.fi-meta` 状态行 `formatBytes(size) · stage`，状态色 done=绿/error=红，`.fi-ok` 完成勾、`.fi-remove` 独立移除按钮事件委托 data-idx；失败条目留清单标红、错误原因内联、不参与总结，汇总 toast「N 个附件提取失败，详见清单」）；**解析进度实时写入状态行**（PDF 读取百分比/逐页进度、Office 解压中，替代原逐文件进度 toast）；旧单标签 fileNameTag/fileClearBtn/fileClear 全部移除（ai_parse 同步升级，`updateFileNameTag` 删除）；`formatBytes` 加入 ai-service 共享导出）。内容随总结请求发送——email `buildFullText()` / workreport `buildInputSourceText()` / ai_parse `runAnalyze` 均按 `status === 'done'` 过滤后组装「`===== 附件 N：文件名 =====` 分界 + 输入框正文」拼 `———` 连接；输入框只保留用户手输文本（可与附件并存）；「清空输入」连清单一起清；草稿仅存输入框文本（附件为会话态，刷新后需重新选择）；workreport 无记录兜底条件改为「输入框文本或已提取附件任一存在」；ai_parse 分析模式判定/邮件识别同按 done 过滤。**实现坑**：逐文件进度回调改写 `entry.stage` 后需同步 `renderAttachmentList()`（innerHTML 重渲染）。另：文本读取层补拒 `.doc/.xls/.ppt` 旧二进制格式（此前会读出乱码并标「完成」）。验证：浏览器实测三页（email 含成功 2 行 + 失败 1 行红标、编辑器保持为空、逐项移除、拦截请求确认附件全文与解析要求均在 user message 中；workreport 兜底模式；ai_parse 分析模式）。
- **email_summary（双副本）**：旧「PDF 200MB / 文本 10MB 超限即拒」改为统一 150MB + 大文本截断（大文本文件从「不可用」变「可用」）；本地 `extractPdfText` 删除改调共享版；`loadedFileName` 变为「，」连接的文件名串（总结元信息 `来源 …` 与历史 `file` 字段沿用，无需改动）；.eml 归一化、fileClear/clearInput 按键不变。
- **ai_parse（双副本）**：**修附件读取缺陷**——accept 含 `.pdf` 但此前 `readTextFile`（readAsText）直读 PDF 产生二进制乱码，现 PDF 走共享提取；页内补引 `pdf.min.js` + workerSrc 配置；补 150MB 校验（超限跳过不中断同批，仅统计实际成功数 toast）；多文件循环处理原有，PDF 读取换 `readAttachmentBuffer` 补读取进度。
- **workreport（本版新增附件支持 + 清空输入，双副本）**：输入区（`.work-input-section`）顶部新增 `.input-toolbar`（样式与 email_summary 同款，hover 用本页 `--neon-green`/`--green-a08` 变量）：「选择附件」（multiple 多选）+ 隐藏 fileInput（accept 同 email 页）+ 文件名标签（✕ `fileClearBtn` 清除）+「清空输入」（`clearInputBtn`：清编辑器 + `work_draft` 草稿 + 附件标签 + 草稿提示复位）；附件内容 `workEditor.setMarkdown` 进编辑器并入草稿（复用 300ms 防抖 saveDraft），页内补引 `pdf.min.js`；绑定加在 `bindEventsSync`（与既有按键同处）。
- **验证**：新增 `tests/attachment.test.mjs` 74 项断言全绿（助手行为与 150MB 恰好通过边界 / 截断首尾保真 / PDF 依赖守卫 / 三页接线源码断言含 multiple 与循环处理 / 双副本段逐字一致——注：根目录与扩展 workreport.html 行尾历史不一致 CRLF vs LF，段比对前归一化）+ 既有套全绿（summary-template 106 / markdown-export 45 / pdf-parse / bridge-timeout / stream-and-url）；node --check 全过；浏览器实测三页多文件载入（workreport 双文本附件合并含分界行、email 多选、ai_parse PDF+文本混合）。

### 3.25 Office 附件（docx/xlsx/pptx）+ 三页「解析要求」输入框（v0.52.0，工作报告 / 邮件总结 / AI 解析）

按用户需求补齐附件格式矩阵（pdf / html / md / **docx / xlsx / pptx**）并在三页统一「AI 先通读全部内容 → 按解析要求 + 所选模板总结」。

- **Office 文本提取（ai-service.js 双副本，Office 段逐字一致）**：OOXML = ZIP 容器——打包 **JSZip 3.10.1**（`jszip.min.js` 97KB，根目录 + `chrome_extension/`，`getJsZipLib` 懒加载 `<script src>`：扩展 getURL → 同目录 → jsdelivr/unpkg CDN 兜底，与 mermaid/pdf.min.js 同模式；非浏览器环境明确报错）。统一入口 `extractOfficeText(file)`：按扩展名分派（`detectOfficeKind`，旧二进制 .doc/.xls/.ppt 报错并提示另存为新格式）→ `readAttachmentBuffer` 读入 → JSZip 解包 → 纯函数 XML→文本（**可直接单测**：`docxXmlToText` 段落换行/表格单元格制表符/剔除 instrText+delText；`xlsxXmlToText` sharedStrings 共享字符串 + inlineStr + 「## 表名」+ 单元格「 | 」连接；`pptxXmlToText` 按 `</a:p>` 分段 + `<a:t>` run 拼接 + 「## 幻灯片 N」，slide 文件按编号排序不依赖 zip 内顺序）→ `truncateLargeText` 统一 12 万字符预算，返回 `{text, truncated, removed}`。**实现坑**：`<w:tab[^>]*>` 会误伤 `<w:tbl>`、`<w:br[^>]*>` 会误伤 `<w:body>`（前缀相同 + `[^>]*` 吃掉剩余元素名），须用 `<w:tab(?:\s[^>]*)?/?>` 限定；单元格末段 `</w:p>`+`</w:tc>` 相邻产生「换行+制表符」，后处理 `\n\t→\t` 合并。
- **三页接入**：accept 列表加 `.docx,.xlsx,.xlsm,.pptx`；附件解析循环加 Office 分支（`AiService.extractOfficeText` / `Ai.extractOfficeText`，失败 toast 跳过不中断同批）。
- **「解析要求」输入框**：工作报告 `.summary-header` 新增 `#summaryInstruction`（`.summary-instruction` 样式随主题）、邮件总结 input-toolbar 新增同 id（`.instruction-input`）；填写后随内容发给 AI——用户消息以「【解析要求】\n…\n\n———\n\n」开头（与 AI 解析页 analyzeContent 同一组装模式），system 仍为所选模板/默认规范，模板与自定义要求并行生效；空则按模板默认结构。持久化：workreport `work_config.summaryInstruction`（change 监听 + init 恢复 + applySyncedConfig 保留）、email `email_summary_config.instruction`（同 template 模式，translate_config 兜底与插件同步两处重建 config 均保留）。
- **工作报告无记录兜底**：`doSummarize` 筛选/勾选记录为空且编辑器有内容（含载入的附件）→ 直接总结编辑器全文（`usingEditor` 标记，dateRange 取当天，用户消息来源标签「输入内容」/「input content」）；两者皆空才报错。
- **邮件页内容形态自适应（用户实测反馈修复）**：邮件页默认系统提示 SKILL_PROMPT（邮件线程四段式，铁律 #1 要求拿不到邮件正文即拒绝）对 PPT/Word 等纯文档附件会输出「缺少邮件正文（PDF），无法生成邮件线程总结」的婉拒——现 `isEmailContent` 判定（`.eml` 附件名或 `looksLikeEmail` 文本特征）分派：邮件线程 → SKILL_PROMPT 原行为不变；纯文档 → 新增 `DOC_SUMMARY_PROMPT`（结论先行/按材料主题组织模块/只列有依据待办/冲突并列标注来源/解析要求优先），用户消息标注「文档内容（来源附件：…）」；显式模板仍最优先。浏览器拦截 `AiService.proxyFetch` 实测三种场景（纯文档/邮件文本/文档+M1 模板）system 与 user 组装全部正确。
- **文件形式的邮件内容（用户实测反馈补强）**：邮件以各种导出文件形式作为附件导入时自动识别——`.eml` 原有归一化；**`.html/.htm` 邮件导出新增共享 `htmlToPlainText`**（readAttachmentText 载入时转换：去 script/style/head/注释、br/p/div/tr→换行、td/th→制表符、剥标签、实体解码、压空行，双副本逐字一致；头部 From/Subject 转换后可被 looksLikeEmail 识别 → 正确走邮件线程规范；普通 .html 文档同受益）；PDF/docx/txt 导出经 pdf.js/OOXML 提取后头部保留，既有 looksLikeEmail 已覆盖；**`.msg`（Outlook 二进制）明确报错指引另存为 .eml/.html**。实现坑：剩余标签须以空串剥除——剥成空格会让制表符相邻空格被压缩规则吃掉（表格分隔失效）。浏览器拦截实测：HTML 邮件导出→SKILL_PROMPT、普通 html→DOC_SUMMARY_PROMPT+来源标注、.msg→报错 toast。
- **验证**：`tests/attachment.test.mjs` 扩至 **145 项全绿**（新增 Office XML 纯函数提取 / 实体解码 / 共享字符串 / 幻灯片乱序 / 旧格式报错 / JSZip 双副本一致 / 三页 accept·解析要求接线 / 内容形态自适应 / HTML 转文本与 .msg 拒绝）；手工构造最小 OOXML 样例（`tests/office_samples/`，python zipfile 生成，含乱序 slide、legacy.doc 与 email_export.html）+ 真实浏览器全链路实测；既有套全绿（summary-template 106 / markdown-export 45 / 其余）。

### 3.26 解析要求输入框升级：自动增高 textarea + ⤢ 大编辑器弹窗（v0.52.1，邮件总结 / 工作报告）

用户反馈：总结要求/解析要求内容多时，单行 `<input type="text">` 只能横向滚动，无法全局查看修改。两页（含 `chrome_extension/` 副本，共 4 份 HTML + 4 份 JS）同款升级：

- **单行 input → 自动增高 textarea**（id 不变 `summaryInstruction`，既有读取/持久化/发送代码零改动）：`rows=1` 起步 44px，`input` 事件里 `height:auto → scrollHeight` 自动长高，上限 220px 后 `overflow-y:auto` 内滚；`white-space:pre-wrap` 支持多行粘贴；init 恢复值后立即调 `autoGrowInstruction()` 按已有内容撑高。外层 `.instruction-wrap`（flex:1 1 260px + min-width）承接原 input 的 flex 布局，⤢ 按钮绝对定位右侧。
- **⤢ 大编辑器弹窗**（`#instrModalOverlay` / `#instrModalText` / `#instrModalSave` / `#instrModalCancel`）：宽 `min(860px,100%)`、`max-height:calc(100vh - 48px)` flex 列布局，文本域 `flex:1` + `min-height:min(280px,40vh)` + `resize:vertical`，长要求可整体查看/修改。**保存 = 写回原字段 + `dispatchEvent(new Event('change'))`**——复用既有 change 持久化链路（workreport `work_config.summaryInstruction` / email `email_summary_config.instruction`），不新增存储写入路径（§3.10 局部写入合并原则天然满足）；Ctrl+Enter 保存、Esc/取消/点击遮罩关闭且不保存。⤢ 按钮 `mousedown → preventDefault()`（§5.2 输入法合成态保护）。
- **实现坑（特异性）**：弹窗文本域规则必须写 `.instr-modal-overlay .instr-modal textarea`——theme.css 触屏媒体查询 `html[data-theme="lf-verdant"] textarea { min-height:44px }` 特异性高于单类选择器，会把 280px 压成 44px；全局 `textarea` 还带 `--inset-field` 内凹阴影，弹窗内显式 `box-shadow:none`（focus 用 `--focus-ring`）。阴影/圆角只用 theme.css 令牌（`--shadow-4`/`--radius-lg`，v0.47.3 约定）。
- **升级段同款约束**：两页 JS 的 `// ===== 解析要求字段升级（v0.52.1）` 段逐字一致（`autoGrowInstruction` + `initInstructionModal`），测试断言锁定双副本一致 + 跨页同款。
- **验证**：`tests/attachment.test.mjs` 扩至 **164 项全绿**（textarea 化/弹窗结构/change 写回/升级段一致性）；既有套全绿（summary-template 106 / markdown-export 45 / bridge-timeout / stream-and-url / pdf-parse）；浏览器实测：12 行长要求自动增高 44→220px 封顶内滚、弹窗保存/Esc/取消/Ctrl+Enter、刷新后恢复且高度自适应、764×429 窄视口弹窗不溢出、lf-verdant 浅色与 lf-graphite 深色配色正常、扩展副本页面冒烟通过。

### 3.27 通读优先规则：先完全理解全部输入与附件，再按要求总结（v0.52.2，工作报告 / 邮件总结 / AI 解析）

用户要求：AI 必须在完全理解所有的输入以及附件的内容之后，再根据用户的要求进行总结。三页全部总结路径（默认提示词 / 25 套模板 / 邮件线程 / 文档总结，中英文）统一注入：

- **单一事实源**：`ai-service.js` 新增 `READ_FIRST_RULE`（中）/ `READ_FIRST_RULE_EN`（英），段标记 `// ===== 通读优先规则（v0.52.2） =====` … `// ===== 通读优先规则（结束） =====`，双副本逐字一致（测试锁定）。规则要点：逐份完整通读全部输入与所有附件（多附件以「===== 附件 N：文件名 =====」分界，禁止跳过）；禁止只凭标题/开头/局部片段下结论；完全理解后再按【解析要求】与结构规范总结；内容标注截断/省略时必须明确声明、禁止臆造被省略部分。
- **注入点（全部追加式，不改既有提示词结构与用户消息组装）**：
  - `summaryTemplatePrompt()` 返回值末尾追加 → 覆盖 25 套模板 × 三页；
  - `analyzePrompt()` / `emailPrompt()`（zh 与非 zh 两分支）返回值追加 → 覆盖 AI 解析默认/邮件模式；
  - 工作报告默认中/英系统提示词引用 `window.AiService.READ_FIRST_RULE(_EN)` 追加（AiService 缺失时兜底空串，与模板路径降级行为一致）；
  - 邮件页 `DOC_SUMMARY_PROMPT` 开头强化为「必须先完整阅读并理解全部输入与附件内容（逐份读全…），完全理解后再按用户要求输出」；`SKILL_PROMPT` 新增铁律 7「通读优先」。
- **用户消息结构不变**：【解析要求】仍在 user 消息最前、材料在后——顺序约束由系统级规则保证，不动既有截断（autoTruncate）/来源分界逻辑。
- **验证**：`tests/attachment.test.mjs` 扩至 **175 项全绿**；既有套全绿；浏览器实测以 `window.fetch` 桩拦截真实请求体，9 场景全过：AI 解析（默认分析/模板 M1/邮件模式）、邮件总结（文档/邮件线程/模板 M2）、工作报告（默认中文/英文输出/模板 M1），系统提示词均含通读优先规则。
- **实测坑**：ai-service 内部 `chat()` 调的是闭包内 `proxyFetch`，覆盖导出属性 `window.AiService.proxyFetch` 不生效——拦截请求须桩 `window.fetch`（网页版 proxyFetch 最终走全局 fetch）。

### 3.28 时间轴导出对齐 voice_transcription：确定性识别 + 行内卡片（v0.52.3，共享 markdown.js + downloadText 闸门）

用户要求：导出文件的时间轴参考 F:\gitee\voice_transcription 项目。移植该项目 `src/lib/ai/timeline.ts`（识别+渲染）/ `exporters.ts`（导出升级）思路，单点实现进共享 `markdown.js`，17 个引入页的预览与全部导出同时覆盖：

- **识别（确定性，不依赖模型输出骨架）**：`tlDetectTable`——表头时间列（时间/日期/时间戳/时间点/when/date，或首列全为 mm:ss）+ 事件/任务列（事件/标题/事项/任务/议题/节点/动作/阶段），≥2 行；状态列（状态/完成情况/进度/结果）→ 任务轴，否则事件轴；说明列合并其余未占用列（' · ' 连接）。`tlParseList`——先剥行首彩点 emoji 再匹配日期（🟢 2026-11-20 …），≥2 条、≥60% 命中、≥50% 带时间戳；✅❌🚧📦 计数判任务轴。仅平铺列表（indent 全等）尝试升级，嵌套/任务 checkbox 不动。
- **渲染 `tlRender`（第二轮按用户样张 1:1 复刻，第三轮改深浅主题自适应）**：行内样式一律 `var(--tl-*, 浅色兜底)`——浅色兜底（#ffffff 面板 / #cbd5e1 竖线 / #0f172a 标题 / #475569 正文 / 四色 #16a34a/#0284c7/#dc2626/#b45309）供导出单文件 HTML（浅色壳）与 md 查看器自成一体；`theme.css`（双副本一致，文件末尾追加）在 5 款深色主题 `html[data-theme=…] .md-timeline` 覆盖为样张深色（#0c1220/#3d5166/#e8eef6/#c9d4e0/#3cb371/#4aa3d8/#e05c66/#d9a520，要点白色），`@media print` 块再覆盖回落浅色（特异性同主题块、源序在后胜出，满足 v0.47.3 打印基线）。版式：15px 空心彩环（2.5px 描边，内底色遮竖线呈断点）+ 同色加粗时间戳与标题同行 + 正文强调 `tlInlineHtml` 保留（**要点**→--tl-strong、*斜体*→--tl-em、`代码`→暗/亮底 chip、链接图片降文本）+ 面板顶部四色图例行；任务轴完成划线 + 状态 chip。检测匹配仍走 `tlStripInline` 纯文本，两套主题同一 DOM。
- **三处接线**：① `renderMarkdown` 表格分支（rows 收集后）与列表分支（buildList 前）命中 → `tlRender` + continue；② `mdToHtml` 走同一渲染器天然一致；③ md 导出双闸门覆盖——`downloadText` 函数首闸门（双副本逐字一致，9 处调用点一处生效）+ 4 处**页面本地直连 Blob 下载点**（workreport/email_summary 结果区 `downloadSummary`、wechat_schedule `triggerDownload`、english_learning `downloadFile`，双副本同款 mime 判定）；非 markdown 下载不受影响；todolist「导出 Markdown」实为剪贴板复制无需接线。
- **`upgradeMarkdownTimeline` 保护**：跳过代码围栏内容、跳过既有 tl-* 骨架（§3.23 模型骨架路线与确定性路线共存不冲突）、幂等（二次升级不再变化）；普通 md/非时间轴表格一字不动；`markdownToWechat` 公众号纯文本路径不改。
- **缺陷坑（已修）**：astral emoji 在字符类 `/[✅❌🚧📦]/` 无 `/u` 标志时按代理对半匹配（🚧=D83D DEA7、🟢=D83D DFE2 共享高代理 D83D）——彩点列表被误判任务轴、徽章塞整句文本；字符类含 astral 字符必须加 `/u`。alternation（如 `/归档|📦/`）按完整序列匹配不受影响。
- **浏览器实测坑**：workreport 页 `#workInput` 经 MdEditor 初始化后**本身即 TEXTAREA**（原 div 被替换），`querySelector('#workInput textarea')` 恒 null——直接 `getElementById('workInput')` 取值/赋值；主题切换需要 `.theme-fab` 点开面板再点 `button.theme-option`（按文本含主题名匹配，选项无 data-theme 属性）；驱动生成时给 textarea 直接赋 `.value` 可能不同步 `workEditor.getMarkdown()` 内部模型（表现为按钮静默无动作）——须 `focus()+select()+document.execCommand('insertText',...)`；API 桩配置要先写 localStorage 再 reload（config 页面初始化时读入内存，事后 setItem 不生效）。
- **验证**：新增 `tests/timeline-export.test.mjs` 44 项全绿（含主题变量兜底、theme.css 双副本一致、5 深色主题覆盖块、@media print 回落块） + markdown-export 45 / attachment 175 / summary-template 106 / bridge-timeout / stream-and-url / pdf-parse 全绿；浏览器 fetch 桩实测：工作报告生成 4 类时间轴 → 预览 3 卡片（事件表/任务表/彩点列表），MD/HTML 导出均含卡片、普通表格/列表保留，lf-verdant 浅色 + lf-graphite 深色截图验证；第三轮主题自适应 computed style 双向实测（graphite rgb(12,18,32)+白要点 / verdant rgb(255,255,255)+深色要点）；第二轮按用户样张换深色圆环风格后，再以邮件线索夹具（含 **7台NG**/`NCR-192001486` 等行内强调）复测：预览 2 卡片 10 环 6 白色要点、导出 HTML/md 下载同款（截图核验，竖线提亮后清晰）。

### 3.29 AI 总结输出对齐 voice_transcription（v0.53.0，三页 + 双副本）

- **背景**：用户要求工作报告/邮件总结/AI 解析三页的 AI 总结输出与参考项目 `F:\gitee\voice_transcription`（HEAD `bbc7594`，`src/lib/ai/summarize.ts` / `templates.ts` / `llm.ts`）对齐。模板正文与 G-SPEC 本已一致（同源 scenario-templates 技能）；缺的是默认自由总结契约、语言机制与超长文 map-reduce。
- **用户决策（clarify）**：① 默认模式也统一套 G-SPEC 契约，与参考自由总结完全一致（替换现有默认格式）；② 语言收敛为参考同款：跟随原文 + 16 种常用语言，三页统一由 `AiService.OUTPUT_LANGS` 渲染。
- **改动**：
  - `ai-service.js`（+ext）：新增 `OUTPUT_LANGS`（17 项，auto name 为空＝跟随原文）、`getOutputLang`、`outputLangNote`（语言指令 + ①-⑦ 对照清单，置 system 最末防契约衰减）、`freeSummaryPrompt`（取代三页旧默认提示词）、`MAP_CHUNK_CHARS=8000` / `MAP_THRESHOLD=12000` / `MAP_MAX_CHUNKS=120`、`MAP_SYSTEM`、`splitByParagraphs`、`mapWithConcurrency`（并发 2，每轮检查 `signal.aborted`）、`summarizeContent` / `analyzeContent` 编排入口；`chat` 支持 `opts.config`（页面级配置）与 `opts.signal`；**取消快路径三处**（chat 预检 / send catch / proxyFetch catch——abort 立即抛 `AbortError`，不再等 `bridgePing` 1.5s）。物理删除 `CONTENT_ANALYZE_PROMPT` / `EMAIL_THREAD_PROMPT`；`READ_FIRST_RULE` 的【解析要求】→【用户额外要求】。
  - `workreport.js`（+ext）：删 `LANG_NAMES_EN`，`LANG_NAMES` 降级为历史展示用 + `auto:'跟随原文'`；`initLangSelect` 渲染 17 项、非法值回退 auto；接 `summarizeContent`（template/userPrompt/lang/config/onProgress「理解全文 x/y」）；输入语言侧 UI `display:none`（元素保留，兼容旧配置与 `saveSummaryResult(...inputLang...)`）。
  - `email_summary.js`（+ext）：删 `DOC_SUMMARY_PROMPT` / `SKILL_PROMPT` / `MAX_INPUT_CHARS=60000` + autoTruncate 首尾截断；语言持久化键 **`config.lang`**（`normOutputLang` 非法回退 auto）；接 `summarizeContent` + AbortController 取消。
  - `ai_parse.js`（+ext）：`langSelect` 渲染 17 项；接 `analyzeContent`（附件分界 `===== 附件 N：文件名 =====`、正文置末、`parts.join('\n\n———\n\n')`）。
  - `workreport.html` / `email_summary.html`（+ext）：`outputLang` 改空 select 由 JS 渲染；workreport 输入语言侧与 lang-arrow `display:none`。
  - `wechat_schedule.js`（+ext）：语言下拉与 `langName` 排除 auto。
- **坑**：
  - 邮件页语言持久化键是 `config.lang` 而非 `outputLang`——测试种子写错键会看似「偏好未恢复」，非缺陷。
  - 浏览器 fetch 桩必须实现 `.text()`（`proxyFetch` 用 `r.text()` 而非 `.json()`），否则落 catch → bridgePing → 「网络请求失败」。
  - workreport 页 `/api/status` 与 `/api/browser-data` 是本地同步服务心跳，非 AI 调用，勿计入请求数。
  - 取消语义：旧 `proxyFetch` catch 先跑 `bridgePing`（1500ms）再抛错，邮件页取消 >2s 才落定；加 abort 快路径后 <0.8s。
- **验证**：`tests/summary-template.test.mjs` 重写 172 项全绿（17 语言表逐字对齐 / freeSummaryPrompt / map-reduce 参数与编排 / 取消快路径 / 双副本 prompt 相等 + abort 快路径锁定）；attachment 193 / markdown-export 45 / timeline-export 44 / bridge-timeout / stream-and-url / pdf-parse 全绿；`node --check` 10 个 JS 通过。浏览器 fetch 桩实测：工作报告（默认 en sys 2014 字符 / 会议纪要模板 sys 8433 字符含时间轴规范 / auto sys 1231 字符无语言注入但保留 G-SPEC+【待确认】，均 temperature 0.3）；邮件总结（短文本 1 请求；20829 字符 → 3 map + 1 final，块最大 7823，final 含顺序正确的【片段 N 要点】，进度「理解全文 0/3→2/3」；en 偏好经 `config.lang` 恢复；取消 <0.8s 落定 toast「已取消生成」）；AI 解析（17 项 / en 恢复 / G-SPEC+语言尾注+【用户额外要求】/ M1 模板分支）；扩展副本三页冒烟（17 项 + `AiService.summarizeContent`）。
- **导出产物对齐（同批追加，用户三项要求）**：① 内容宽度 1180→**1280px**（参考 `exporters.ts` DOC_CSS，与 App `max-w-7xl` 同步），打印收回 **760px**（A4@96dpi）；② 视觉全面换参考规格：白底 `#fff`/字 `#1f2937`/行高 1.75，主色 teal `#0f766e`→靛蓝 `#6366f1` 系（h1 下划线 3px / h2 左竖条 4px+1.3em / 表头 `#eef2ff` 深靛字 / 代码块 `#111827` / 引用 `#f5f6ff`+`#a5b4fc` / mermaid 主题变量 + cScale0..11 + pie1..6 全靛蓝化），**模块卡片功能保留**（details.mod 折叠/逐模块复制/工具栏/modsrc——用户 clarify 决策）；③ 命名改总结标题：新增 `AiService.summaryFileTitle(md)`（首个 `# ` 标题→去 `[\/:*?"<>|]`→30 字→回退「AI总结」）+ `timestampName(name, ext)`（`名-YYYYMMDD-HHMMSS.ext`），三页 HTML/MD 导出共用（workreport/email 走 `AiService.*`，ai_parse 走 `Ai.*`），HTML `<title>`/header 也用总结名；历史批量导出保留旧命名（多条总结无单一标题）。
- **导出坑**：mindmap/pie 走独立 cScale/pie 色板不吃 primaryColor（base 主题默认黄/多彩）；mindmap 节点下划线 `.section-N line` 的 stroke 由 mermaid 内部从默认色板推导、cScalePeer 覆盖不全 → 导出壳 CSS `[class*="section-"] line{stroke:…!important}` 压过 SVG 内 #id 规则；任务列表须 `li.task-item{list-style:none;margin-left:-1.2em}` + `accent-color`（同预览 theme.css:1268），否则圆点与复选框双重标记。
- **导出验证**：markdown-export 45→**59 项**全绿（命名 5 项 + 版式/打印/排版细节 + cScale/pie + 下划线覆盖 + 双副本导出面/三页站点 marker；并修复双副本样式段比对的长期空洞——旧锚点「导出壳」不存在致切片恒空串，改真实锚点 + `length>5000` 下限）。浏览器实测：三页 + 扩展副本 workreport 下载文件名 `<总结标题>-YYYYMMDD-HHMMSS.html/.md` ✓；1440 视口 `.page` 实宽 1280 ✓；计算样式（th `#eef2ff`/pre `#111827`/h1 边框 `#6366f1`/行高 28px）✓；真实 CDN mermaid 内嵌渲染全靛蓝（含节点下划线）✓；任务列表去圆点 + accent ✓；截图目视无溢出/错位。

### 3.30 全站控件精修 + 靛蓝 Iris / 曜石 Obsidian（v0.54.0，共享 theme.css/theme.js）

- **控件精修层（theme.css §8c/8c.2，双副本）**：高度令牌 `--ctl-h:34px`/`--ctl-h-lg:42px`（min-height 兜底「只抬不压」，不改页面 padding/响应式）；次级按钮字重 600 + `--radius-md` + hover translateY(-2px)；主 CTA 字重 650 + letter-spacing .02em；焦点环 `var(--primary)`（保留 !important，页面级 `:focus{outline:none}` 后加载，WCAG 2.4.7）；Toast success/info 用 `rgba(var(--green-rgb,64,160,130),…)`/`rgba(var(--primary-rgb,90,130,190),…)` 带回退；`.btn-record/.btn-summarize/.translate-btn .kbd` 统一白字（深色字压渐变主色底对比不足，全主题通病）。
- **源序坑（重要）**：各页 `<style>` 在外链 theme.css **之后**加载，同特异性页面胜出 → 共享层精修用 `button.btn-tool` 等**元素限定选择器**抬高特异性温和压过，只统一字重/圆角/悬停，不动排布。
- **新主题 2 款（10→12）**：`lf-iris` 靛蓝（浅，`#f6f6fa`×`#6366f1`，与导出壳同源）/ `lf-obsidian` 曜石（深，`#121218`×`#8b93f8`+琥珀 `#f5a623`）。注册三处×2 副本（变量块/`.theme-swatch`/THEME_GROUPS+DARK_THEMES）。**变量协议升级**：基线 = 旧 10 块变量名交集（85 项），新块须覆盖 **106 项超集**（补 17 项：`--green/--green-a12/--cyan-a12/--green-a20/--red-a08/10/12/--accent2-a10/--white-a08/12/15/--md-pre-color/--md-table-border/--md-th-bg/--scanline-opacity/--grid-opacity/--star-opacity`）；旧块不回改。
- **WCAG 分级**：iris/obsidian/verdant 严格档（正文 4.5:1 / 大字与 UI 3:1）；旧款底线 dim≥2.5、btn 白字≥1.5（lf-sky 2.89 / lf-orbit 1.75 属历史配色，27 处严格缺口记为已知遗留，本轮不改旧配色）。
- **主题切换过渡**：`applyTheme` 挂 `theme-transitioning`（0.35s !important）400ms 后移除，body 自身 transition 接续 → 计算色完全落地约需 2-4s；浏览器量测/截图必须等过渡结束，否则拿到中间值。
- **验证**：新增 `tests/theme.test.mjs` **38 项**全绿（注册一致性/超集/WCAG 分级/精修层/双副本）+ 既有 7 套全绿；浏览器实测 workreport/index × Iris/Obsidian：面板 12 选项（滚动可达）、data-theme/data-mode 落地、body 背景计算色、btn-tool/btn-summarize 计算字重圆角、kbd 白字、截图目视。

### 3.31 主题精简 12 → 3（v0.55.0，共享 theme.css/theme.js）

- **删除 9 款**：verdant/paper/mist/sky（浅）+ graphite/slate/midnight/orbit/nocturne（深）。删除 = 「三处注册 × 双副本」的逆操作：第 1 节变量块、第 6 节色板、theme.js THEME_GROUPS/DARK_THEMES 全删；**第 4 处**迁移 map 补映射（见 §3.4.1 硬规则）。`:root` 兜底锚点移交新默认 `lf-iris`（与 iris 块并列声明，JS 加载前浅色回退一致）。
- **连带清理**：第 12 节「青屿专属组件层」整层删除（--radius:16px 覆盖、44px 触控 min-height、词头卡覆盖等随之失效，相关测试断言同步移除）；`.md-timeline` 深色选择器组收敛为 obsidian 单款；popup.css 硬编码主题 id 选择器、tests/timeline-export、tests/wx-scheduler-mock.e2e 的主题桩同步改现存 id。theme.css 2469 → 1315 行、theme.js → 250 行，双副本逐字一致。
- **验证**：tests/theme.test.mjs 重写 38 → **71 项**全绿（注册/零残留/set/迁移/`:root` 锚定/超集/WCAG/精修层）+ 既有 7 套 + wx e2e 全绿；浏览器实测 index：面板 3 选项（浅 2/深 1）、默认 iris、残留 lf-graphite→obsidian（data-mode=dark 保留）、lf-verdant→iris、cream/obsidian 计算色与截图。
- **量测坑（后台标签页节流）**：主题切换过渡在后台标签页被 Chromium 节流，sleep 8s 后计算色仍可能停在上一主题；量测/截图前先注入 `*{transition:none!important}` 临时禁过渡（拍完移除），或确保标签页前台活跃。


### 3.32 插件配置启动同步修复（v0.55.1，邮件总结/工作报告/英语学习）

- **根因**：插件弹窗配置存 `chrome.storage` 的 `config` 键（全局权威，README「插件配置一键同步到所有页面」），邮件总结/工作报告/英语学习另有本页私有配置（`email_summary_config` / `wr_work_config` / `apiConfig`）承载模板/语言等偏好。启动时三页先读私有配置（旧模型），插件新值只靠 content script 启动推送（`syncConfigToPage` 的 postMessage）覆盖——该推送在 content script（`document_start`）发出时页面脚本尚未注册 message 监听器，必然丢失。首页 v0.25.11 已用 `request-config` 启动握手修复同类竞态，其余页面未跟进。
- **修复（双副本逐字同步）**：① 邮件总结/工作报告/英语学习在监听器注册后补发 `{source:'linguaflow-page', type:'request-config'}`（content.js 应答 `syncConfigToPage`：写 localStorage('translate_config') + postMessage，页面既有 applySyncedConfig 覆盖连接三字段；无扩展环境无人应答零副作用）；② `ai-service.js` `initConfigSync` 末尾统一补同一握手（AI 解析/AI 提示词/微信工具/英语学习的 initConfigSync 通道全覆盖）；③ 工作报告扩展页 `init()` 补「插件 config 为连接信息权威源」读取（isExtension 时 `storage.get(['config'])`，baseUrl/apiKey/model 覆盖 `work_config`，语言/模板偏好保留）——扩展页无 content script 注入，握手不可达，必须直接读；④ 修复 english_learning.js v0.41.0 的 initConfigSync 调用漏写 `()`（IIFE 从未执行，统一通道与握手真正生效）。
- **验证**：新增 `tests/config-sync.e2e.mjs`（playwright-core + 本机 Chromium for Testing + 真实未打包扩展；隔离：扩展临时副本的 127.0.0.1:8765 同步服务地址改死端口 + 拦截测试源外全部 http(s) 请求，不触碰本机同步服务/真实备份）：场景① http 与 file:// 冷启动 × 7 模块（页面 .js 延迟 600ms 确定性复现「推送早于监听器」）② 扩展内 7 页冷启动 ③ 实时同步 ④ 无扩展回退（各页保留本页配置），共 46 项断言；改前复现三页旧模型，改后全绿。既有 7 套 node 测试全绿。


### 3.33 商务模板库 18 套 + 精美视觉套件（v0.56.0，工作报告 / 邮件总结 / AI 解析三页共用）

用户要求：把本机 `ai-template-kit` 技能的模板重新加入三页供选择，并把另一项目（voice_transcription）本轮已验收的「总结文档美观要求」应用到本项目**所有模板**。

- **模板源**：`C:\Users\Administrator\.agents\skills\ai-template-kit\`（references/{summary,minutes,charts,fishbone,mindmap}.md 提炼的 18 套结构）。**运行时不读该目录**（网页版与扩展必须自包含），按 voice_transcription 项目已整理的 `scripts/ai-kit-templates.json`（18 套 `{id,name,type,desc,prompt}`）逐字内嵌。
- **唯一定义点**（`ai-service.js` 双副本，模板段逐字一致）：
  - `SUMMARY_TEMPLATES` 25 → **43 项**：原 M1-M5 / D1-D5 / T1-T5 / E1-E5 / W1-W5 不动，新增 **K1-K18**，`scene: "🧰 商务模板库"`（与 voice_transcription 同款分组名，含 emoji）；`label` 取技能模板名、`hint` = 类型 · 一句简介。
  - `SUMMARY_TEMPLATE_PROMPTS` 新增 K1-K18 专属正文（一页纸高管摘要 / 五段式日周报 / 工程失效分析一页纸 / 金字塔 MECE / SCQA / KPT 复盘 / STAR / 7 段式纪要 / 决策型纪要 / 客户访谈 / 周会 1:1 / 1-2-3 图表页 / 周报数据卡 / 数据故事五幕 / 6M 鱼骨 / 线上事故 6 类 / 通用导图大纲 / 框架四件套）。旧 8 个 id（exec/weekly/kpt/star/minutes/chart/fishbone/mindmap）保持删除，历史选择自动回落默认。
  - **`SUMMARY_TEMPLATE_VISUAL`（新增）**：独立数据源 `scripts/visual-contract.json`（取自源项目 voice_transcription，本项目无 scripts/ 目录）逐字内嵌，1204 字符，含 ①封面 ```svg 深色卡（900×260 / #0f172a / #facc15 结论 / #94a3b8 范围行）②按内容配图（SVG 饼/条/折线、mermaid flowchart/mindmap、风险概率×影响表）③每模块 1 个 emoji、关键数字加粗、✅⚠️❗ 徽章、待办/对比/指标一律表格、**议题独立一行且 emoji 不得重复** ④**结构视觉触发**（`## N 标题` / 「指标 | 数值」两列表 / 风险列表 ❗⚠️✅ 前缀——与渲染端一一对应）⑤保真底线 ★邮件撰写类例外。**`summaryTemplatePrompt()` 与 `freeSummaryPrompt()` 统一追加** → 25 场景 + 18 商务 + 三页默认总结全部获得视觉要求（不是只给 K 系列）。
  - prompt 结构变为：模板正文 → G-SPEC → **视觉套件** → 【本任务说明】→ 时间轴骨架（可选）→ 通读优先 → 【用户额外要求】→ 【输出语言】（最末，防契约衰减）。
- **三页接入**：下拉分组不再写死 `['会议纪要',…,'邮件撰写']`，`initTemplateSelect()` 改为**从 SUMMARY_TEMPLATES 按声明顺序派生 scenes**（workreport/email_summary/ai_parse × 双副本共 6 处）——以后新增场景零改动。三页下拉均为 44 项（默认 + 43），第 6 组「🧰 商务模板库（18）」。
- **验证**：`tests/summary-template.test.mjs` 扩至 **288 项全绿**（43 套清单 / 六组数量 5×5+18 / K1-K18 专属正文关键词 / 每套视觉套件仅一次 / 顺序 正文→G-SPEC→视觉→本任务说明→通读→用户要求→语言 / 双副本 prompt 相等）；`tests/rich-render.test.mjs` 新增 34 项；浏览器实测三页下拉 44 项 6 组、K1 真实请求 system 2742 字符含 K1 正文+G-SPEC+视觉套件+通读优先、K1 结果按新渲染出卡片+KPI（截图）。

### 3.34 富文本视觉加工管线（v0.56.0，共享 markdown.js，预览与全部导出一次生效）

用户要求：把 voice_transcription 的「总结文档美观要求」应用到本项目所有模板 —— 即模块独立卡片、卡内结构化（编号章 / KPI 数字卡 / 灰头细线表格 / 圆点虚线列表 / 封面纹理）、议题彩色标签（逐议题换色）、待办与风险彩色徽章。**渲染层单点实现**，与提示词层（§3.33 视觉套件）一一对应。

- **位置（唯一定义点）**：`markdown.js`（双副本逐字一致）新增「富文本视觉加工」段——`MDR_CSS` + `mdrRichUpgrade(blocks)`；`renderMarkdown(md, opts)` 在块数组渲染完成后执行（`opts.rich!==false`），命中 .mdr-* 组件时在输出最前注入**一次** `<style class="mdr-css">`（预览 innerHTML 可生效，导出随内容带走）；块引用递归传 `{rich:false}` 防嵌套卡片；`global.markdownRichCss()` 供导出壳复用同一份 CSS。
- **五类加工**：
  1. **模块卡片化**：含 h2 的结构化文档 → 首个 h2 之前的内容包 `.mdr-hero`（渐变 + 22px 细网格纹理），每个 h2 段落包 `.mdr-sec` 卡片（圆角 14 / 令牌阴影）；无 h2 的普通文档不加卡片（编辑器预览/短文本零影响）。
  2. **编号章**：`## 2 标题` / `## 📌 2 标题` → `<span class="mdr-no">02</span>` 圆角编号 chip（emoji 前缀容错、两位补零）；无编号标题不误伤。
  3. **KPI 数字卡**：「指标 | 数值」两列表格（2–8 行、标签 ≤20 字、值 ≤14 字且含数字）→ `.mdr-kpis` 网格，数值四色轮换；不达标回落普通表格。
  4. **议题彩色标签（三形态）**：h3/h4 编号议题（议题/话题/主题/Topic+序号、`N.`、`①`）、整段加粗+紧跟列表、列表项加粗头+嵌套列表；**同一卡片 ≥2 个候选才启用**（防误伤），六色轮换（primary/blue/orange/green/red/accent2）。
  5. **待办/风险彩色徽章**：表格列语义识别——负责人/责任人/owner/对接人 → 六色哈希（**同名同色**）、优先级/等级/严重级/状态 → 红/琥珀/绿/蓝语义色、截止/期限/due/ETA → 琥珀（逾期/超期红）；风险/未决/待办/阻塞/隐患/行动类卡片内的列表，行首加粗短语或 ❗⚠️✅ 前缀 → 徽章（**emoji 语义优先于词面**）。
- **时间轴增强（同文件）**：`tlParseItem` 移植 voice_transcription 的 `LEAD_TIME_RE/LEAD_SEQ_RE` —— 行首支持 `[00:23]` / 全角冒号 `00：23` / h:mm:ss / **片段N·阶段N·环节N·期N**；`‖` 分列、`｜` 分字段的**纪要双栏行**「片段1｜Ben｜**复现背景** ‖ 要点」→ 时间+发言人（👤）+加粗标题+要点；行首彩点 emoji 直接决定圆环颜色（🔵🟦 蓝 / 🟤🟫🟡 琥珀 / 🔴🟥 红 / 🟢🟩✅ 绿 / 📦⚪ 灰），不再依赖关键词猜测；上限 40 → 60 条。**修坑**：`\d{1,2}[./月-]\d{1,2}` 会把「3.5 版本发布」误判日期——点分日期必须带 `日` 或以 `/` 分隔（既有测试锁定）。
- **主题适配（关键约束）**：所有颜色写成 `var(--token,#浅色兜底)`——`--bg-card/--bg-card2/--glass-border/--text*/--primary-aNN/--green-a12/--red-a12` 直接取 `theme.css` 令牌，blue/orange/accent2 无 alpha 令牌处用 `rgba()` 兜底 + `color-mix(in srgb,var(--blue) 13%,transparent)` 渐进增强；**不新增任何写死深色值**（timeline-export 测试原有断言继续保持）。浅色/深色三主题实测：卡片 `rgb(255,255,255)` / `rgb(26,26,34)`，KPI `rgb(99,102,241)` / `rgb(139,147,248)`，徽章与议题标签随主题换色。打印规则：卡片去阴影、hero 纹理隐藏。
- **导出联动**：`mdToHtml()` 逐模块 `renderMarkdown(s.body,{css:false})`（模块卡仍是 `details.mod`，不叠 `.mdr-sec`），文档 `<style>` 里追加 `window.markdownRichCss()` → **全文档只注入一次组件 CSS**；徽章/KPI/议题标签/时间轴在 HTML 导出中原样呈现（与 v0.51.0 起的 teal 导出壳共存，不覆盖其表格样式）。md 导出不变（纯 markdown + 时间轴卡片闸门）。
- **验证**：`tests/rich-render.test.mjs` 34 项全绿（卡片/编号章/KPI/三形态议题与防误伤/徽章同名同色与 emoji 定色/片段N 双栏时间轴/注入边界/导出壳单次 CSS/公众号纯文本不受影响/CSS 令牌约束/双副本）；既有套全绿（summary-template 288 / markdown-export 59 / timeline-export 44 / attachment 193 / theme 71 / pdf-parse / stream-and-url / bridge-timeout）；浏览器实测 workflow：workreport 真实生成结果（hero + 卡片 + KPI）、浅色 lf-iris / 深色 lf-obsidian 截图、导出 HTML 打开即呈现徽章与风险标签（截图）。

### 3.35 英语学习「学习卡」：单词卡 / 句子卡（v0.58.0，双副本 + learning-cards.css）

- **位置**：`english_learning.html` 输入区下方 `.el-card-maker`（模式切换 + 生成按钮）；样式独立为 `learning-cards.css`（根 + `chrome_extension/` 各一份，逐字一致，测试锁定）；卡片逻辑在 `english_learning.js` 的 `// ===== 学习卡（单词卡 / 句子卡）` 段（双副本逐字一致，`tests/learning-cards.test.mjs` 以 core-block 比对）。
- **交互**：`data-card-mode="word|sentence"` 模式按钮 + `#makeCardsBtn`；结果渲染 `.el-deck > .el-flashcard > .el-flashcard-inner`，点击/Enter/Space 翻转；喇叭 `[data-speak]` 先于翻面判断，不会误翻；顶部 `#fcFlipCount` / `#fcFlipBar` 进度。
- **输入分诊**：`splitCardWords` 按行/逗号/分号/顿号切分、去重、去列表符号；`splitCardSentences` 按行 + 句末标点切分并复用 `SENT_ABBR` 防 `Mr./e.g.` 误断；一次最多 8 张，单词模式 >8 词视为句子并提示切换「句子卡」。
- **AI 契约**：`buildCardPrompt` 要求只返回 `{kind:'cards',mode,cards}`；单词卡字段 `word/ipa/pos/tag/cn/meaning/sents[2]/tip/syn`，句子卡字段 `sentence/translation/structure/chunks[2-4]/tip/alts[1-2]`；`parseCardPayload` 容忍代码围栏/裸数组，`normalizeCard` 用输入项兜底缺失的 word/sentence。
- **数据链路**：历史 content 存 `{kind:'cards',mode,cards}`；`displayResult` 首行分支 → `displayCards`（同时同步模式按钮）；`resultToMarkdown`、`historyItemHTML`、`generateMarkdown` 均有 cards 分支；`currentResultMd = cardsToMarkdown(...)` 供复制/微信转换。
- **样式与主题**：全部颜色走 `--el-*` 令牌；卡片展示用 `--fc-serif`（Fraunces 600，随包 @font-face）；单词卡高 444、句子卡 520（移动端 560），flex 居中 340 宽、3/2/1 自动换行；打印时展开背面。
- **字体统一（v0.58.1 / v0.59.0）**：本页在 `learning-cards.css` 里把 `body/.el-wrapper` 收束到霞鹜文楷，标题/展示用 **Fraunces**（v0.59.0 起替换 Instrument；卡片同字体），IPA 用 Inter/Segoe UI；**移除页面 Google Fonts 外链**，文楷子集必须含 ASCII/Latin/常用符号（当前 3,960 字 / 887KB），否则英文会落到 Segoe UI/YaHei，和中文文楷混排。Fraunces 35KB latin-600 + OFL 随包，`--fc-serif` 与 `--font-display` 同源。
- **自动学习卡与配图（v0.59.0）**：`autoGenerateCards` 在 `learnWord` 成功后按 `detectAutoCardMode`（≤4 词单词卡；1–8 句句子卡）生成，渲染到 `#autoCardsSection`（结果区上方），与详细讲解并存；`#autoCardsToggle` 默认开并写 `englishAutoCards`，关闭后只走原请求；`autoCardRun` 令牌防旧请求覆盖新查询。配图：prompt 强制每卡返回 `imageQuery`，`hydrateCardImages` → `searchCardImage` 用 Openverse `license=cc0,pdm`，过滤横图/尺寸，缓存 `englishCardImageCacheV6` 30 天，统一用 Openverse thumbnail 并排除 3D/渲染/插画/图表标题；无图保留 `.el-fc-media` 渐变+首字母/引号，不出现破图。卡组进度改用 `.el-deck-count/.el-deck-bar` 类（两套卡组不再冲突 id），事件委托同时绑定 `#resultContent` 与 `#autoCardsContent`。
- **语速（v0.59.1）**：卡组 `.el-deck-hint` 内有「语速」下拉（`CARD_RATE_OPTIONS` 1.2–0.5×，默认 1.0）；`applyCardRate` 同步 `#rateSlider/#rateValue` 与所有 `.el-deck-rate`，写 `englishCardRate`；卡片喇叭调用 `speakText(text,'en-US',cardRate)`；`loadFromStorage` 恢复卡组后必须再 `applyCardRate(cardRate)`，否则 HTML 里旧的 select 值会覆盖持久化语速。
- **发音与命中层（v0.58.1）**：`backface-visibility:hidden` 只影响绘制，不阻止隐藏面参与命中；必须按 `.flipped` 状态给 `.el-fc-front/.el-fc-back` 设置 `pointer-events`（可见面 auto，背面 none），否则背面喇叭被正面索引盖住，真实点击只会翻回正面。测试必须用真实鼠标（CDP `click_at_xy` / `elementFromPoint`），`element.click()` 会绕过命中层；后台标签页 CSS transition 会被节流，需禁用过渡或等前台截图后再测。卡片朗读强制 `'en-US'` 并优先匹配英文系统音色（`pickVoice`），无英文音色时用可用音色兜底并提示安装英语（美国）语音包。
- **关键坑（必读）**：`learning-cards.css` 必须放在页面 `<style>` **之后**（文件末尾 `<link>`，不能只跟在 theme.css 后）。页面重置 `.el-wrapper * { margin:0; padding:0 }` 与本文件 `.el-fc-back { padding:… }` 特异性相同，源序在前会被清零，表现为卡片无内边距、脚注 margin-top:auto 失效、内容顶到边缘。卡片背面脚注里的 SVG 必须带 `.el-fc-hint`/`.el-fc-back-foot svg` 尺寸与 `fill:none`，否则默认 300×150 黑色 SVG 会显示成大片黑块。
- **验证**：`tests/learning-cards.test.mjs` **60 项**；全套测试全绿；浏览器实测单词卡/句子卡生成、翻面、真实点击喇叭、自动生成与配图、语速 0.8×/0.6× 与刷新持久化、历史回放、复制、MD/HTML 导出、Iris 浅色与 Gilt 深色、1440/390 宽、4 卡居中。

### 3.36 微信工具：聊天记录读取保真（v0.60.4，`wx_reader.py` 发言人判定）

- **现象与根因**：页面读出的发送人与微信界面对不上，正文还夹着 `raymondben:` 之类账号串。两条根因——① 微信 4.x 群聊消息在库内 `content` 带「发送者账号:\n」前缀（界面不显示），旧读取原样透出；② 上游 `_msg_row_to_dict` 的 `sender_username` 取 `message_resource.db` `SenderName2Id` 的 **rowid**，而消息按库分片、每片各有一套编号，跨片必串号（真机 2139 条群消息：同一 `sender_id=17` 一会儿解析成「李寳川」一会儿是「raymondben」，而 raymondben 才是该群成员）。本人消息 `sender_id==2` 且 `sender_username` 为空，旧实现回退成「会话显示名」，于是自己说的话被记到群名/对方名下——AI 总结的「责任人」栏因此整片错。
- **修复链路（`wx_reader.py`）**：`_SENDER_PREFIX` 解析前缀 → `_Roster`（`get_group_members` 名册，`remark or nick_name`，与微信显示口径一致）→ `_split_sender`（前缀账号能对上成员或通讯录才剥前缀并据此定人；认不出就整段保留，防「note:\n正文」这类巧合）→ `_fallback_sender`（系统消息→「系统」；`sid==2`→本人昵称；`sender_username` 命中名册才采信；1对1 一律归会话对象；群聊其余归「群成员」——宁可不命名也不写错名字）→ `_refine_type`（含 `<refermsg` 的 49 类标「引用」）。另把 @ 提及后的 U+2005 分隔符归一为空格（微信不可见），超长正文截断加 `…`。
- **读全与否如实上报**：`read_messages` 三元组 → 四元组 `(messages, scanned, display, meta)`，`meta={hit,dropped,kept,scan_capped,scan_limit,max_rows}`；默认 `scan_limit` 3000→20000、`max_rows` 800→1500。`server.py` 透传 `meta`；页面 `sumStatsText(d)`（双副本）在 `dropped`/`scan_capped` 时于统计行追加「⚠ …」——旧版静默截断是「与实际内容不符」的另一来源。
- **昵称守卫**：`_install_nickname_guard` 兼做按实例缓存成功结果（一次读取不再逐条回查 contact.db），**失败不缓存**（一次撕裂不得把昵称永久固化成空）；`_reset_db` / `_purge_merged_cache` 同步清 `_disp_cache` / `_self_cache`。
- **会话显示名**：`resolve_target` 群号优先 `group_id_to_name`；名称搜索时昵称/备注任一精确相等即命中，显示名**备注优先**（旧实现 `nick_name or remark` 会把有备注的人显示成昵称）。
- **验证**：`tests/test_wx_reader_clean.py` 12 项 + `tests/wx-scheduler-mock.e2e.mjs` 68 项；真机（微信 4.x + pyenv 3.12.9）「Lyft Asia」群 112 条前后对比前缀残留 0、发送人与 content 前缀计数完全一致（35/22/20 + 本人 9）；30 天大群 570 条同样归位（167/138/127/92/34）；1对1「Jonathan Chen」33 条恢复双人对谈（旧版把自己的 21 条全标成对方）。**改的是服务端 `wx_reader.py`：用户需重启 `wechat_scheduler` 服务才生效。**

### 3.37 学习卡配图相关性门控（v0.60.4，双副本 `english_learning.js`）

- **现象**：学习卡配图与单词含义不符。根因不在缓存或渲染，而在检索语义：Openverse 是**全文匹配**，`license=cc0,pdm` 的池子又小（多为 Flickr/NARA 档案照），于是 `schedule` 命中「F-35 … scheduled to begin」、`onboarding` 命中「on board the Navy Yard」、`deadline` 命中「Deadline Falls 瀑布」；旧重试链还会把查询砍到**单个泛词**（`parts.slice(0,3).forEach(w => tries.push(w))`），`aging test fixture` → `fixture` → 教堂彩窗、`salt spray test` → `salt` → 圣经文句，错图再被写进 V6 缓存 30 天。
- **门控（`imgRelevance`）**：标题与 tags 分集合、**整词命中**才计分（不做词干/前缀还原，`scheduled ≠ schedule`）；单词查询 1 次整词命中即可，多词查询要求「**非泛词中心名词**（`IMG_GENERIC` 剔除 test/office/meeting 等档案标题高频词）命中 **且** ≥2 个实词命中」；不满足即返回空串 → 卡片保留渐变+首字母的排版兜底。设计取舍：**错图比无图更糟**（既误导记忆又污染学习卡观感）。
- **重试链（`cardImageTries`）**：原查询 → 去虚词组合 → 前两个/后两个实词的相邻组合，最多 4 次；**永不退化为单个泛词**。`searchCardImage(query, used, anchor)` 额外接受词锚定（单词卡=该词，句子卡=句子实词）作为最后一次窄化重试，`data-img-anchor` 挂在媒体槽上，`hydrateCardImages` 读取传入。
- **择优与缓存**：候选只看相关度前三（真机反例：全池捞高分会把「Micro Test Chamber」换成 tags 撞词的直升机照）+ 同标题前 40 字符去重（「Team Andersen finance … reimbursement」三连刷榜）；缓存键 `q0|anchor` 升 **V7**，`dropLegacyImageCache()` 在首次 hydrate 时删掉 V6；`rememberCardImage()` 写回前重读合并——此前并发 hydrate 各持一份快照整体覆盖，9 张卡最后只剩 1 个键。
- **prompt 契约**：imageQuery 改为「1–4 个纯英文具体名词短语，末词必须是画面主体，抽象词/中文/整句一律留空」；`saneImageQuery` 在代码侧兜住模型不听话的情况（CJK 检测 `/[\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/`、实词数 1–5）。
- **验证方式（可复用）**：用 `new Function` 直接抽出 `english_learning.js` 里 `function cardStr` → `function hydrateCardImages` 的发货片段，注入 `navigator`/`localStorage` 假对象后打线上 Openverse 对拍（比另写一份探测脚本可靠，测的就是用户实际跑的代码）；Node 需 `NODE_USE_ENV_PROXY=1 https_proxy=http://127.0.0.1:7897`，Python 会自动读注册表代理所以之前一直能用。浏览器端到端要用 `window.fetch` 桩替换 `/chat/completions`（返回 `{kind:'cards',mode:'word',cards:[…9 张…]}`）再点 `#makeCardsBtn`；**后台窗口里 `loading="lazy"` 的卡片图不会绘制**（naturalWidth 恒为 0），要么把 `img.loading` 改 eager 再测，要么在前台窗口测，别误判成图挂了。
- **已知残余**：全文检索无法消除多义（`deadline` 仍可能配到「Deadline Falls」瀑布）——CC0/PDM 池子里确实没有更好的“截止日期”照片；要彻底解决只能换图源（带归属要求的更宽许可）或改用语义检索，属于后续决策，不在本次修复内。

## 4. 版本与分支历史

| 版本 | 关键改动 |
|------|---------|
| v0.60.4 | **微信工具聊天记录读取保真 + 学习卡配图相关性**：微信侧——发言人改由 content 前缀 + 群成员名册判定（上游 SenderName2Id rowid 跨分片串号），本人按 sender_id==2 实名、1对1 归会话对象、引用标「引用」，剥离界面不显示的「账号:\n」前缀，`/api/messages` 增 `meta{hit,dropped,scan_capped}` 并在页面提示未读全（scan 3000→20000 / max 800→1500）；英语学习侧——配图改整词命中 + 非泛词中心词门控，重试不再退化成单个泛词，搜不到就不配图（缓存升 V7、清 V6、写回重读合并）；tests/test_wx_reader_clean 12 项、wx-scheduler-mock.e2e 68 项、learning-cards 82 项、真机双向复验 |
| v0.60.3 | **鎏金主题字体设置与奶油一致**：theme.css §12 鎏金层删除 `--font-display` 覆盖与 h1–h4 字体/字重/字距规则（`.hero-sub` 字距、em 斜体改写一并移除，仅留 em 古金强调色）；两主题共用 :root 字体栈与标题排版，切换只变配色/金边/纸纹。删除 Instrument Serif 两枚 woff2（双副本）+ `@font-face`；霞鹜文楷保留（英语学习页）。tests/theme 78→81（`--font-display` 单点声明 / §12 零字体覆盖 / Instrument 零残留）；浏览器复验 index+english 两主题字体计算值零差异、配色照常切换 |
| v0.60.2 | **英语学习页：API 配置默认收起 + 学习结果卡片网格**：`apiConfig-content` 初始 `collapsed`，点击/Enter/Space 展开并同步 aria；`#resultContent` 详细讲解改 2 列卡片网格（≤960px 单列），词头/长翻译/整句单词讲解跨列，学习卡 deck 不套网格；tests/learning-cards 67 |
| v0.60.1 | **主题删减为 2 款 + 学习卡 3 风格 + 标题字体修复**：删除青瓷/松烟/曜石，只留奶油（默认）/鎏金；旧 light 残留→cream、dark→gilt；每个输入生成 3 张风格卡（词：核心/场景/拓展，句：结构/场景/升级），420px×3 列并排，≤3 个输入；卡组标题改页面文楷（修宋体回退）；tests/theme 78、learning-cards 64 |
| v0.60.0 | **删除靛蓝 Iris；新增青瓷 Celadon（浅，默认）/ 松烟 Pine（深）；英语学习页放大**：5 款主题（浅 2/深 3），青瓷月白纸 #f0f5f1 × 青瓷绿 #2f7a68 × 铜 #b07a58，松烟松墨绿黑 #0c1411 × 青玉 #8fbfa8 × 烟铜 #c99a6d；`:root`/迁移默认 lf-celadon，旧 lf-iris 自动迁移；页面 root 16→19px、wrapper 15→19px；卡片 340×444→460×560（句子 680/720）、配图 148→210、字级同步放大，≤520px 长词降档；tests/theme 99、learning-cards 61 |
| v0.59.1 | **学习卡朗读语速可调 0.5×–1.2×**：卡组标题下新增「语速」下拉（1.2/1.0/0.9/0.8/0.7/0.6/0.5×），单词卡/句子卡/例句/自动卡组共用；修改同步顶部滑杆与所有卡组，写入 `englishCardRate` 持久化，刷新保持；自动卡与换一批也带当前语速。tests/learning-cards 57→60 |
| v0.59.0 | **学习卡：Fraunces 字体 + 查询后自动生成 + 配图（双副本）**：卡片/展示字体换为随包 Fraunces 600（35KB，OFL），整页仅文楷正文 + Fraunces 展示；卡片生成栏新增「查询后自动生成」开关（默认开、localStorage 记住），learnWord 后自动推断单词/句子模式并在结果上方出一组卡，可换一批，失败不影响讲解；AI 卡返回 `imageQuery`，前端 Openverse CC0/PDM 搜图 + 横图/尺寸过滤 + 30 天缓存 + 统一 thumbnail/排除 3D 插画 + 无图渐变/首字母兜底。tests/learning-cards 49→57；真实查询/配图/移动端复验 |
| v0.58.1 | **英语学习页字体统一 + 学习卡发音修复（双副本）**：正文/控件统一霞鹜文楷、标题/展示统一 Instrument Serif（IPA 用 Inter/Segoe UI）；移除 Google Fonts 外链，文楷子集补入 ASCII/Latin/符号（3,960 字 / 887KB），不再因网络/地区退化成雅黑+Segoe 混排；修复双面卡命中层（按翻转状态给 `.el-fc-front/.el-fc-back` 分配 `pointer-events`），背面喇叭不再被正面索引盖住、点击不再误翻整卡；卡片朗读强制 `en-US` 并优先英文音色，中文音色兜底 + 一次性安装提示；真实鼠标点击验证单词/句子卡。tests/learning-cards 49 项 |
| v0.58.0 | **英语学习「学习卡」：单词卡 / 句子卡（双副本 + learning-cards.css）**：输入区生成栏 + 模式切换；单词卡（正面 word/IPA/POS/场景/中文，背面释义、2 句职场例句金色高亮、同义替换、地道提示）；句子卡（正面原句，背面译文、句型/时态、2–4 意群拆解、语气提示、同义改写）；点击/Enter/Space 翻面、逐项朗读、已翻进度、3/2/1 居中卡堆、句子卡 520/560；严格 JSON `{kind:'cards',mode,cards}`，历史回放、复制 Markdown、MD/HTML 导出均含卡；全部颜色走主题令牌。关键坑：learning-cards.css 必须放在页面 `<style>` 之后，否则被 `.el-wrapper *` 重置清零；背面脚注 SVG 需限尺寸/fill:none。tests/learning-cards.test.mjs 42 项；全套全绿；浏览器 6 场景 × 1440/390 实测 |
| v0.57.0 | **新增深色主题「鎏金 · Gilt」（theme.css/theme.js 双副本 + fonts/ 字体双副本）**：墨黑暖底 `#0b0d10` × 古金 `#d3ad6a` × 钢青 `#8fa6a3`，奶油正文 `#f3eee5`；106 项变量超集 + 色板 + `DARK_THEMES` 注册。专属质感层（theme.css §12，仅 lf-gilt、`@media screen`）：英文标题 Instrument Serif、中文标题霞鹜文楷 Medium（GB2312 一级字 + 全站 UI 的 3758 字子集，840KB，OFL 1.1 随包）、亮金字标、实心古金图标砖+深墨图标、卡片古金发丝边/顶缘受光、噪点 0.075 soft-light、古金选中态、按钮金属顶缘；保存配置统一深铜金底、el-btn-success/danger 退为薄涂细边、toast info/success 压深。打印回落浅色（顺手修正 .md-timeline 打印选择器特异性）。tests/theme.test.mjs 71→88 项；全套 8 套全绿；浏览器实测 6 页 × 1440/390 + 四款往返 + iframe 跟随 + 字体按需加载（document.fonts.check / resource timing） |
| v0.56.0 | **商务模板库 18 套（K1-K18）+ 精美视觉套件全模板注入 + markdown.js 富文本视觉加工管线（三页 × 双副本）**：`SUMMARY_TEMPLATES` 25→43（新增 scene「🧰 商务模板库」），K1-K18 正文内嵌 ai-template-kit 18 套；`SUMMARY_TEMPLATE_VISUAL`（visual-contract.json 逐字，1204 字符）由 `summaryTemplatePrompt`/`freeSummaryPrompt` 统一追加 → **25 场景 + 18 商务 + 三页默认总结全部获得视觉要求**；三页模板下拉 scenes 改为从清单派生（44 项 6 组）。共享 `markdown.js` 新增富文本管线：模块卡片（.mdr-hero/.mdr-sec + 网格纹理）、编号章（.mdr-no）、KPI 数字卡（指标|数值 表）、议题彩色标签三形态（同卡 ≥2 才启用、六色轮换）、待办/风险彩色徽章（负责人同名同色、截止琥珀/逾期红、优先级语义色、emoji 优先）；时间轴识别补 `[00:23]`/全角冒号/片段N/双栏 `‖`+`｜` 与彩点定色、上限 40→60。全部颜色 `var(--token,#浅色兜底)`，深浅主题自适应、导出壳单次注入同一 CSS。详见 §3.33/§3.34。验证：新增 tests/rich-render.test.mjs 34 项 + summary-template 扩至 288 项（43 套/六组/视觉套件仅一次/prompt 顺序）+ 既有 8 套全绿 + 浏览器实测三页下拉 44 项、K1 真实请求与结果渲染、浅/深主题与导出 HTML 截图 |
| v0.55.1 | **插件配置启动同步修复（邮件总结/工作报告/英语学习，双副本）**：三页启动优先读本页私有配置，content script 启动推送早于监听器注册即丢失 → 重开页面停在旧模型（首页 v0.25.11 已修，其余页未跟进）；补 `request-config` 启动握手（三页 + `ai-service.js` initConfigSync 统一补，AI 解析/AI 提示词/微信工具同类竞态一并加固），工作报告扩展页 init() 补插件 config 权威读取（扩展页无 content script，握手不可达）；修复 english_learning v0.41.0 initConfigSync 漏写 () 未执行。详见 §3.32。验证：新增 tests/config-sync.e2e.mjs 46 项全绿（http/file:// × 7 模块 + 扩展 7 页 + 实时 + 无扩展）+ 既有 7 套全绿 |
| v0.55.0 | **主题精简 12 → 3 款（共享 theme.css/theme.js，双副本）**：删除青屿/纸感白/雾霭/晴空/石墨/板岩/午夜/轨道/夜曲 9 款（变量块/色板/注册三处×2 副本 + 第 12 节青屿专属层整层），仅留 靛蓝 Iris（新默认，`:root` 移交）/奶油 Cream/曜石 Obsidian；getSavedTheme 迁移 map 补 9 删除款 + 重指向 cat-*/v0.47.2 旧目标（深色残留不静默变浅）；theme.css 2469→1315 行。详见 §3.31。验证：tests/theme.test.mjs 重写 71 项 + 全套 8 套 + wx e2e 全绿 + 浏览器实测（面板 3 选项/默认/迁移/计算色/截图） |
| v0.54.0 | **全站控件精修 + 两款新主题（共享 theme.css/theme.js，双副本）**：§8c/8c.2 控件精修层（高度令牌只抬不压/次级按钮字重 600+圆角+hover -2px/主 CTA 650+字距/焦点环主色化/Toast 令牌化/CTA kbd 白字；元素限定选择器压页内后加载样式）；新增浅「靛蓝 Iris」深「曜石 Obsidian」（10→12 款，注册三处×2 副本，106 项变量超集协议）；新增 tests/theme.test.mjs 38 项（注册/超集/WCAG 分级/精修层/双副本）。详见 §3.30。验证：8 套测试全绿 + 浏览器实测 workreport/index × 双新主题（面板 12 选项/切换落地/计算样式/截图） |
| v0.53.0 | **AI 总结输出对齐 voice_transcription（三页，双副本）**：默认提示词统一 G-SPEC 自由总结契约（旧默认格式物理删除）；输出语言收敛 17 项（跟随原文+16 语言，OUTPUT_LANGS 统一渲染，语言指令置 system 最末+①-⑦ 对照清单）；超长文 map-reduce（>12k/8000 块/并发 2/上限 120 块，替代邮件 60k 首尾截断）；取消快路径（abort 立即抛 AbortError）；chat 支持页面级 config+signal。**导出产物同批对齐**：HTML 内容宽 1280px/打印 760px、视觉换参考靛蓝规格（保留模块卡片功能）、mermaid cScale/pie 色板靛蓝化、下载文件名取总结标题（summaryFileTitle+timestampName，三页共用）。详见 §3.29。验证：summary-template 172 + markdown-export 59 项全绿 + 既有套全绿 + 浏览器实测三页与扩展副本（命名/宽度/配色/mermaid 渲染） |
| v0.52.3 | **时间轴导出对齐 voice_transcription（共享 markdown.js，双副本）**：移植确定性识别（时间列表格/彩点日期列表）+ 彩色圆环时间轴卡片渲染（1:1 复刻用户指定 Gmail 线索样张，深浅主题自适应：行内 var + 浅色兜底，theme.css 深色覆盖，打印回落浅色），预览/HTML 导出/MD 导出三处一致；downloadText 闸门 + 4 处页面本地直连下载点按 text/markdown 统一升级（upgradeMarkdownTimeline，幂等+围栏/骨架保护）；修复 astral emoji 字符类无 /u 误判。详见 §3.28。验证：tests/timeline-export.test.mjs 44 项全绿 + 既有套全绿 + 浏览器实测（浅/深主题截图） |
| v0.52.2 | **通读优先规则（工作报告/邮件总结/AI 解析三页，双副本）**：ai-service.js 新增 READ_FIRST_RULE(_EN) 共享规则，summaryTemplatePrompt（25 模板）/ analyzePrompt / emailPrompt 统一追加；工作报告默认中/英提示词引用追加；邮件页 DOC 提示词强化 + SKILL 铁律 7。AI 必须先完整阅读理解全部输入与附件，再按【解析要求】总结。详见 §3.27。验证：tests/attachment.test.mjs 175 项全绿 + 既有套全绿 + 浏览器实测 9 场景请求体 |
| v0.52.1 | **解析要求输入框升级（邮件总结/工作报告，双副本）**：单行 input → 自动增高 textarea（44px 起、220px 封顶内滚）+ ⤢ 大编辑器弹窗（860px 宽、min(280px,40vh) 高、Ctrl+Enter 保存/Esc 取消），保存写回原字段复用既有 change 持久化；弹窗选择器提升特异性防 theme.css 触屏规则压制。详见 §3.26。验证：tests/attachment.test.mjs 164 项全绿 + 既有套全绿 + 浏览器实测（增高/弹窗/持久化/窄视口/浅深主题/扩展副本冒烟） |
| v0.52.0 | **附件支持 Office 文档（docx/xlsx/pptx）+ 三页「解析要求」输入框**：打包 JSZip 3.10.1（jszip.min.js 双副本），ai-service.js 新增 extractOfficeText 统一入口 + docx/xlsx/pptx 纯函数 XML→文本提取（12 万字符预算截取，旧 .doc/.xls/.ppt 明确报错）；三页 accept 与解析循环接入 Office 分支；工作报告与邮件总结新增 `#summaryInstruction` 解析要求输入框（随内容以「【解析要求】」段发给 AI，与模板并行生效，持久化 work_config.summaryInstruction / email_summary_config.instruction）；工作报告无记录时兜底总结编辑器内容。详见 §3.25。验证：tests/attachment.test.mjs 145 项全绿 + 既有套全绿 + 手工 OOXML 样例浏览器实测 |
| v0.51.1 | **附件统一处理 150MB 上限 + 三页多文件附件/清空输入补齐**：ai-service.js 新增共享助手（checkAttachment / extractPdfText 自 email 上移 / truncateLargeText / readAttachmentText / readAttachmentBuffer 带读取进度，双副本逐字一致）；统一规则 >150MB 拒绝、文本 >10MB 截首尾载入；**三页多文件**：workreport/email fileInput 加 multiple（ai_parse 原有），逐个校验/解析超限跳过不中断，多文件合并载入加「附件 N：文件名」分界行；email_summary 旧 PDF 200MB/文本 10MB 拒绝规则改为统一 150MB+截断；ai_parse 修复 .pdf 直读乱码（走 pdf.js 提取）+ 补 150MB 校验；**工作报告新增「选择附件/文件标签/清空输入」**（本版补齐第三页），三页 HTML 补引 pdf.min.js（workreport/ai_parse）。详见 §3.24。验证：tests/attachment.test.mjs 74 项全绿 + 既有套全绿（106/45/其余）+ 浏览器实测三页多文件 |
| v0.51.0 | **总结模板切换为 scenario-templates 25 套（工作报告 / 邮件总结 / AI 解析三页共用）**：移除 v0.49.0 的 8 套 ai-template-kit 模板（旧选择自动回落默认），内嵌用户本机 scenario-templates 技能的 25 套可粘贴提示词（专属正文 + 共享【输出契约】G-SPEC 构建时拼接，与技能生成内容/格式一致），下拉按 会议纪要/日报周报/任务提取/邮件总结/邮件撰写 5 组 optgroup 分组；工作报告（default=要点总结不变）与 AI 解析（auto=原行为不变）沿用既有接入，**邮件总结页新增「总结模板」下拉**（default=邮件线程四段式规范不变，持久化 `email_summary_config.template`）；未知/旧 id 自动回落默认。详见 §3.23。验证：tests 重写 89 项全绿 + 既有套全绿 + 浏览器实测三页（分组渲染/持久化/旧 id 回退） |
| v0.50.1 | **同步回滚三缺陷修复 + 页面闲置灰屏自愈**：① content.js 启动拉取改按 RECORD_SYNC_KEYS 做 CS→LS 键名映射（v0.25.3 起误用网页键名直读 chrome.storage，8 个映射键的「扩展权威源」启动同步从未生效——跨端不一致与恢复后旧值复活循环的根因）；② data-sync.js `applyState` 补 LS→CS 归一化（与 background applyRestoredState 同规则），恢复后扩展模块可读到数据；③ cloud-sync.js 恢复确认框明示备份时间 vs 本机最后备份、备份更旧显式 ⚠；④ 闲置自愈三层（wasDiscarded 丢弃页刷新 / GPU 合成失效强制重排 / 扩展上下文失效自动重载，弹层开着不刷防丢草稿），sidepanel.js 同款含全部 iframe。事故复盘与数据抢救（git 提交 `d2c28a47` → 恢复文件，不入库）见 §3.22。验证：node --check 全过 + 备份仓库 8000+ 提交时间线核对 + 两副本逐字一致 |
| v0.50.0 | **重装扩展自动恢复页面记录**：Chrome 移除扩展清空 `chrome.storage.local`，本版补「重装后自动恢复」——`onInstalled`（install 且本地为空）拉本机服务 `GET /api/browser-data`（空则兜底 latest.json 快照）写回；页面兜底经 `linguaflow:autoRestore` 消息复用同一逻辑；**键名归一化**（备份最后推送者胜、可能为网页版键名，按 RECORD_SYNC_KEYS 逆映射 + translate_config→config 翻译回扩展本名，同名保留扩展侧）；恢复成功 `lf_restored_info` → 页面轻提示「已恢复 N 项」；`chrome.storage.onChanged→schedulePush` 消除 60s 心跳备份窗口；仅本地为空才恢复（重新加载不移除绝不覆盖），API Key 红线不变恢复后需重填。详见 §3.21。验证：语法检查 + 既有单测全绿 + 服务真实备份数据仿真归一化（work_records 5/summaries 4/history 5 等正确还原） |
| v0.49.0 | **总结模板体系（工作报告 + AI 解析，双端同步）**：模板结构取自 `ai-template-kit` 技能（专业总结/会议纪要/图表总结/鱼骨图/思维导图），8 套模板（exec/weekly/kpt/star/minutes/chart/fishbone/mindmap）集中定义在 `ai-service.js` 的 `SUMMARY_TEMPLATES` + `summaryTemplatePrompt(id, langName)`，双副本逐字一致；工作报告页「AI 要点总结」区新增「总结模板」下拉（**默认要点总结保留且行为不变**，选择持久化 `work_config.summaryTemplate`，总结历史追加模板标签）；AI 解析分析模式新增同款下拉（**任务抽取模式隐藏**，`auto`=原行为含邮件 playbook，显式模板优先于 playbook，持久化 `ai_parse_state.template`）；非中文输出走「输出语言最高优先级」覆盖段（同 emailPrompt 模式）。详见 §3.20。验证：新增 `tests/summary-template.test.mjs` 27 项全绿 + 既有测试套全绿 + 浏览器实测（下拉/联动/记忆/真实请求携带模板 prompt/历史标签） |
| v0.48.1 | **快照保留份数 14 → 365（约一年）**：用户把 10-16 起的历史快照归档进同步仓库后，原 14 份上限会从次日起每天轮走最旧的归档快照（git 历史虽可找回，但抽屉快照列表不可见）。提高到 365 份；超出上限的轮转语义不变（删工作文件夹文件、git 提交记录删除）。改动仅 `sync.py SNAPSHOT_KEEP` + 全部文档表述同步（README/USAGE/wechat_scheduler README/server API_DOC）；服务重启生效，其他机器随项目代码拉取后生效。两台机器现均为 `gitee`+`github` 双远端对称配置（Windows 端由 v0.48.0 后的一次分叉修复完成：Mac 仅推/拉 gitee 致 Windows 被拒，已 merge -X ours 并入 Mac 提交并对齐三端） |
| v0.48.0 | **Git 私有仓库云同步双推（Gitee+GitHub 互备）+ 首次接入保护 + 云端较新提示 + macOS 目录浏览修复**——云同步通道双模（git 克隆目录=自动 commit/pull --rebase/push 全部远端，普通文件夹=网盘镜像不变）；新机器接入保护防空数据覆盖云端；`remote_info` 云端较新提示（chip+抽屉一键恢复）；`list_dirs` POSIX 分支与 JS 分隔符自适应修 macOS「浏览…」失效；`.gitattributes`+LF 写盘消除跨平台换行抖动；文案全面去 Google 化。**架构/协议零破坏**：`drive_path` 字段名、备份包格式、快照策略、脱敏红线不变。详见 §3.18。验证：e2e 47→62 项全绿（含双 bare 远端双推、接入保护、云端较新）；**扩展弹窗两修复**：保存按钮被 max-height:380px 裁剪（→480px）、lf-verdant 断点 .toast 规则泄入 popup 致保存提示成满高大块（popup 专属组件升 #toast 特异性），见 §3.19 |
| v0.47.3 | **全站立体感/质感升级（10 套主题自动受益）**：① `--shadow-1..4` 由纯黑单层改为「接触阴影 + 定向主投影 + 环境光遮蔽」三层结构，颜色统一取各自主题的 `--shadow-tint-rgb`（浅色只留色相不加黑、深色再叠纯黑遮蔽），**修掉"一套黑影套 10 个主题"**；`var()` 回退必须写成逗号三元组（`var(--shadow-tint-rgb,15,23,42)`），否则阴影整体失效。② 新增 4 个立体面令牌 `--bevel-top`（顶缘受光，浅 .90 白 / 深 .12 白）/ `--bevel-bottom`（底部接触线）/ `--inset-field`（内凹面）/ `--vignette`（画布四周压暗），在 `html[data-mode]` 浅深两块内分档定义。③ 新增 **第 8b 节「立体感增强层」**（置于第 8 节末、第 9 节前）：控件三态（静置 `--shadow-1` → 悬停 `--shadow-2` → 按下 `--inset-field` 沉入）、浮层 4 级（`.theme-panel`/弹窗/抽屉）/Toast 3 级、内容面 2 级（`.el-result-card`/`.word-card`/`.kb-col`/`.side-card`）；卡片基座补 `var(--bevel-bottom)`、`.bg-canvas` 补 `var(--vignette)`；浅/深卡片 hover 统一改为 `var(--shadow-3), var(--bevel-top), 品牌辉光`。④ 页面联动：`english_learning.html`（双副本）`--el-shadow-*` 由写死黑阴影改接全局刻度 + 顶缘受光；`todolist.html`（双副本）`.filter-group` 凹槽改用 `--inset-field`；青屿专属层（§12.3/12.4）hover 并入新刻度并保留品牌绿辉光。全程零新增颜色字面量、主题块未改动（仍 85 项变量自洽），新增规则只用变量。**验证**：两副本行号逐行对齐（`theme.css` 2080 → 2149 行，净增 69 行全部是令牌与 8b 层）；`rgba(var(...))` 括号闭合与 `var()` 三元组回退经 grep 审计；⚠️ 沙箱 PowerShell/git 仍不可用（`STATUS_DLL_INIT_FAILED`），**未跑浏览器实测/截图**，阴影层数与强度是按物理层次推导的，若某主题投影偏重/偏轻，只调该主题的 `--shadow-tint-rgb` 或在 mode 块微调 α 即可（勿改结构） |
| v0.47.2 | **主题：试制 6 款网络参考配色主题、评审后全部删除，主题集维持 10 款（浅 5 + 深 5）**。曾做出（均按既有 85 项变量协议写全，`theme.css` 第 1 节 `1b` 子节、色板、`theme.js` 的 `THEME_GROUPS`/`DARK_THEMES` 四处齐全）：晨曦 Dawn（Rosé Pine Dawn）、极地 Polar（Nord Snow Storm）、和纸 Washi（Kanagawa Lotus）、东京夜 Tokyo（Tokyo Night）、深林 Forest（Everforest Dark）、玫瑰松 Rosé（Rosé Pine）——六款分两批按用户反馈删除，**最终 `theme.css` 2382 → 2080 行（= 本轮起点）、`theme.js` → 247 行**，变量块/色板/注册项零残留（grep 仅剩迁移键）。**保留的产物**：`getSavedTheme()` 迁移 map 新增 6 键（`lf-dawn→lf-paper`、`lf-polar→lf-mist`、`lf-washi→lf-cream`、`lf-tokyo→lf-slate`、`lf-forest→lf-nocturne`、`lf-rose→lf-midnight`），防止本地残留选择造成「变量回落 `:root` + 深色被误判浅色」；§3.4.1 沉淀了主题全集表与「新增/删除主题的 3 处注册点 + 迁移规则 + 对比度自检口径」。**过程验证**：全程无 shell（沙箱 `STATUS_DLL_INIT_FAILED`），靠逐行审读 + grep 审计（13 → 10 个 `html[data-theme]` 块、色板行数、`DARK_THEMES` 键数、两副本行号对齐）确认清理完整；未跑浏览器实测 |
| v0.47.1 | **英语学习句子模式判定加固 + 模式回显**（v0.47.0 的 50 词分界在真实文本上会误判，本版修掉）：① 新增 IIFE 内 `countWords(text)` / `countSentences(text)`（均在 `english_learning.js` 第 500-530 行，双副本逐字一致），`learnWord()` 改用二者取代原先的 `word.split(/\s+/)` 与 `word.split(/[.!?]+(?:\s|$)/)`——`countWords` 只统计含 `\p{L}`/`\p{N}` 的 token（`—`、`...` 等纯标点不计词）；`countSentences` 要求句末标点**后接空白或文本结尾**并排除三类伪句末：词内句点（`3.14`、`U.S.`）、省略号（`...`/`…`）、缩写或单字母点链（`SENT_ABBR` 白名单含 Mr/Dr/Inc/Jan-Dec/u.s/e.g/a.m 等 + `/^[a-z](\.[a-z])+$/`），后接小写字母或逗号也不算句末，末尾无标点仍计一句。**修的 bug**：含缩写的单个长句（如 `... the U.S. government said ... Dr. Smith ...`）此前被算成 3+ 句 → `isPassage` 为真 → 落进材料模式，拿不到句式/时态讲解；现在正确走句子模式。② 新增 `isShortSentence = isSentence && wordCount <= 50`，提示词分支改用它；短句分支要求「所有单词（同一个词只讲一次）逐一讲解，一个都不要漏」；长句分支要求「只挑 8-15 个重点/较难单词，挑中的每个都 `is_difficult: true` 且 `detail` 不可省略」（原措辞允许长句分支返回 `is_difficult: false` + 空 detail，会让「重点讲解难点单词」落空）；两分支的 `structure` 均要求**先点明句型与核心时态的英文名称**（如「主从复合句 · 一般过去时」）再拆成分与语法点。③ `displayResult(result, meta)` 新增第二参数 `meta.wordCount`：句子卡汇总行改为模式回显（≤50 词「已对句中全部 M 个单词逐一讲解，其中 D 个难点单词已深入讲解」/ >50 词「已挑选 M 个重点/难点单词讲解，其中 D 个附难点详解」），无词数时回退原文案；`<p>` 加 `class="el-sense-note"`。调用点两处均传词数（`learnWord()` 传本次统计值；`loadHistory()` 传 `countWords(item.word)`，故历史回放与学习时回显一致，且无需改历史数据结构）。`resultToMarkdown` / `generateMarkdown` / `historyItemHTML` 的难点 ⭐ 与徽章逻辑未动。**验证**：双副本逐字一致（改动后两份均为 1292 行、关键行号完全对齐）；`countSentences` 逻辑经手工推演 12 例（`Hi. How are you?`→2；`Wait... what?`→1；`The U.S. economy is big.`→1；`Mr. Smith went home.`→1；`3.14 is pi.`→1；`He said "Stop." Then left.`→2；含 Dr./U.S. 的 57 词单句→1 → 走 >50 词分支；`One. Two. Three.`→3 → 材料模式）。⚠️ 本次运行的沙箱内 PowerShell / git 全不可用（进程创建报 `STATUS_DLL_INIT_FAILED 0xC0000142`），故 `node --check` 与浏览器实测**未能执行**，只做了逐行审读；接手者请补跑 §5.3 的语法检查与一次真机句子学习 |
| v0.47.0 | **英语学习句子讲解按长度差异化（50 词分界）**：句子模式判定放宽为 `wordCount > 4 && sentenceCount <= 2`——去掉原 60 词上限（超 60 词单句此前会落入材料模式，拿不到句式讲解）。提示词按 50 词分界：≤50 词「对句中所有单词（去重）逐一讲解」；>50 词「不逐词，挑 8–15 个重点/较难单词，跳过 the/is/of 基础词」。两分支统一要求难点单词返回 `is_difficult: true` + `detail` 难点讲解（难在哪/常见搭配用法/易错点，简短 markdown），简单词留空；SENTENCE_SCHEMA 相应扩两字段。渲染：难点词卡片 `.el-sense-difficult` 高亮 + `.el-sense-difficult-badge`「难点」徽章 + `.el-sense-detail` 难点块（判定用 `is_difficult \|\| detail`，容错模型只给其一）；单词讲解汇总行显示难点词数；`resultToMarkdown` / `generateMarkdown` 句子分支加 ⭐ 标记与 `  - 难点讲解：` 嵌套子项（detail 换行折叠为空格，markdown.js 嵌套列表已支持）；`historyItemHTML` 历史回放/HTML 导出同步难点徽章与讲解。15000 字符超长截断由材料模式扩至句子模式共用（提示词引用 `material` 而非原始 `word`）。**双副本**：english_learning.js 根目录 + chrome_extension 逐字一致（cp 同步）；难点样式 6 行分别插入两份 english_learning.html（锚点不同：根版插在 `.el-result-card .md-rendered strong` 前、扩展版插在「学习历史」注释前）。≥3 句长材料仍走材料模式（未改动），≤4 词单词学习不变。验证：node --check 通过 + 模式边界 6 例实测（1/2 词→单词模式、17 词→逐词、57 词单句→难点、≥3 句→材料模式） |
| v0.46.0 | **智能翻译译文一键转微信格式（网页版 + 扩展全页）**：译文区（`index.html` / `fullpage.html`）新增「微信格式」按钮，点击在翻译卡片底部（translate-bar 之后）展开「💬 微信格式」区块，复用共享 `markdownToWechat`（v0.45.0 结构还原版，未改动）转纯文本 + 独立复制按钮。数据源为 `outputText.dataset.text`（与复制/草稿/历史同源）；陈旧保护挂 5 个钩子（`renderResult` / `doTranslate` 起始 / 译文 `input` / `clearSource` / 草稿恢复）内容一变即隐藏。函数名 `convertResultToWechat` / `copyResultWechat` / `resetWechatSection`；index 用内联 onclick，fullpage 按 id 绑定。样式沿用 `.wechat-*` 模式但区块用主题变量自适应深浅色。微信格式转换至此覆盖 6 处（智能翻译×2 / 工作报告 / 邮件总结 / AI 解析 / AI 提示词 / 微信工具 AI 总结），接入清单见 §3.11。验证：Node 语法检查 + 内置浏览器实测两页（浅色纸感白/深色石墨主题、转换正确性、复制通路、陈旧隐藏、扩展页 bindEvents 手动执行无报错） |
| v0.45.0 | **微信格式还原预览结构 + 8 处历史勾选导出 + 同步三断点 + 输入保护原则**：① `markdownToWechat` 重写（双副本）——表格转按显示宽度对齐、单元格列内折行的文本表格（`:---:` 生效，仅列数 >6 退回键值块）、标题全层级符号（`【】`/`■`/`▍`/`▸`）、多行引用转 `▎` 块并识别 `> [!warning]` 告警、ASCII 加粗转 Unicode 粗体（`isWide()` 须把 SMP 数学字母算窄，否则表格错位）、代码块缩进保留、收尾清理改为"表格/代码行只去行尾空格"。② 8 处历史区域统一「勾选 + 全选 + 导出 MD/HTML」（见 §3.17），移除原「导出全部 JSON」按钮（翻译历史/工作记录/英语学习/邮件总结）；AI 解析 parse 历史转任务表格 Markdown。③ 同步修复：manifest `content_scripts` 补 `all_frames: true`（index 内 7 个工具页是 iframe，此前内容脚本不注入 → 双向全断）、`onRecordSync` 网页分支匹配 `wr_`/`td_` 前缀键、index.html 顶层帧补 `record-sync` 订阅、英语学习扩展页启动引导改为以 chrome.storage 为权威（原会把旧副本推盖回云端）。④ 输入保护原则落地（见 §3.16）：保存/取消/导入不再清输入，载入历史前 confirm，输入框邻按钮 `mousedown` preventDefault（防输入法未上屏内容被丢），并补上扩展全页版/弹窗版**从未绑定**的 Markdown 预览按钮。⑤ 微信工具「AI 总结」按钮永久发灰修复（写死 `dim-50` + 读取失败不恢复禁用）。⑥ 翻译页输入区可 `resize: vertical`（须同时取消 flex 拉伸）；修两栏与分区线错位（`width:auto` 覆盖 theme.css 的 `width:100%`）；修 workreport `init()` 漏读 `work_summaries` 致历史总结刷新后恒空。验证：无头浏览器 44+13+19 项断言 + Node 单测，全绿 |
| v0.44.0 | **同步覆盖审计 + 网页↔扩展记录互通补全**（系统性扫描 8 模块实际使用的 localStorage/chrome.storage 键 vs RECORD_SYNC_KEYS vs data-sync 收集范围）：缺口=① email_summary_draft（自动保存草稿）无反向 relay；② 微信工具 ws_api_base/ws_api_token/ws_risk_ack/ws_sum_lang/ws_contacts_cache 五键无任何跨端通道（扩展版 store.set 双写 chrome.storage ✓ 但映射表缺失，网页版 store.set 只写 file:// localStorage）。修复=record 同步映射表（background.js）与 content.js 启动预填清单各补 6 键（含 ws_api_token——本地双向一致，Drive 推送仍被 SECRET_DROP 剔除）；email_summary.js 草稿自动保存补 relayRecord；wechat_schedule.js store.set 网页分支补 `window.top` postMessage relay（数据入 chrome.storage）+ 双环境实时缓存刷新监听（扩展 onChanged / 网页 storage 事件更新 store.cache）。**Drive 同步确认**：data-sync.js 全量 localStorage/chrome.storage 收集 + SECRET_DROP 剔密已天然覆盖全部模块记录，无需改动 |
| v0.43.0 | **修复英语学习页扩展环境下完全失效的真正根因：MV3 CSP 阻止内联脚本**——扩展版 english_learning.html 是全站唯一把全部逻辑写在内联 `<script>` 的模块页（其他页均为外部 JS），MV3 扩展页面默认 CSP `script-src 'self'` 直接阻止该脚本执行 → 配置加载/同步/单词学习/历史全部交互在扩展环境中静默死掉（页面渲染正常极具迷惑性）。修复：内联脚本（998 行）提取为外部 `english_learning.js`（根目录 + chrome_extension 双副本逐字一致，含 gfAsync 字体切换 prelude），html 改外部引用，字体行 `onload` 内联属性同步改 `id="gfAsync"`（CSP 同样阻止内联事件处理器）。v0.42.0 的 areaName 修复仍有效（onChanged 监听在外部 js 中正常注册）。**架构说明**：打破 v0.21.0"根版内联=ext js 逐字一致"约定，改为与 workreport 等页一致的外部 JS 架构。⑦ **连带修复：全站 `--green` 基础色变量缺失**（用户报告"保存配置/保存今天内容按钮无质感、浅色主题下不可见"）——theme.css 历史上只定义了 `--green-rgb` 与 alpha 变体，从未定义 `--green` 基础色；v0.38 修 Tailwind 色时引用 `var(--green)` 引入回归（按钮背景解析为 none，浅色主题下白字彻底隐形）。修复=9 主题块各补 `--green: rgb(var(--green-rgb))` 与缺失的 `--green-a12`/`--cyan-a12`（rgba 同源形式），ai-panel.css 的 `--white-a06`（未定义）→ `--white-a10`。**教训**：修"硬编码色→令牌"时必须先确认令牌存在（评审报告作者不知道项目里 --green 不存在）；系统性校验用"全量 var 引用 vs 已定义集合"比对 |
| v0.42.0 | **修复 Chrome 114+ onChanged 签名变更导致的全站实时同步失效**（用户截图实证：popup 保存配置后英语学习页不填入）：Chrome 114 起 `chrome.storage.onChanged` 第二参数由 string `'local'` 改为 context 对象 `{areaName, incognito}`，全站 19 处 `area === 'local'` / `area !== 'local'` 判断在新版 Chrome 永远为 false/true → 所有实时监听静默失效（background 广播、content.js 中继、ai-service initConfigSync/onRecordSync、email/todolist/workreport/english_learning/index 各页监听全部中招）。此前"其他页面能同步"是假象——数据层 `loadConfig()` 每次请求实时读存储掩盖了 UI 层失效。修复=16 文件统一双签名兼容 `(area === 'local' \|\| (area && area.areaName === 'local'))`（!== 同理），单元验证旧 string/新 context 双模式 4 例全过。**教训**：涉及 Chrome API 的监听判断必须兼容两代签名 |
| v0.41.0 | **英语学习配置同步统一通道 + todolist 品牌区对齐 hero 规格**：① 英语学习页新增 `AiService.initConfigSync` 调用（三处：根 html / ext html / ext js）——复用其他页面已验证可用的统一通道（扩展环境 chrome.storage.onChanged + 启动 get('config')，网页环境 postMessage），与 v0.40.0 的 storage 事件/专用监听形成多通道冗余，applySyncedApiConfig 幂等；postMessage 模拟验证表单自动填入；② todolist 品牌区升级至子页 hero 同规格：图标砖 40→48px（svg 20→24、圆角 12→14）、字标 1.5rem→`clamp(1.35rem,2.6vw,1.8rem)`、gap 12→15px，实测 48px 砖 + 28.8px 字标 + 同排。**注意**：扩展行为未变时先在 chrome://extensions 重新加载扩展 |
| v0.40.0 | **用户反馈五项修复**：① 移除三套灵感库主题（书斋 Study / 鎏金 Navy / 极光 Aurora，主题 12→9 款；**教训**：批量正则删除 theme.css 块时非贪婪 `[^]*?` 从最早注释头起匹配，连带吞掉相邻 8.1 Nocturne 块——已重建恢复，删块正则必须锚定目标 id 紧邻的注释头）；② **英语学习页配置同步修复**：根因=content.js 的 postMessage 广播只触达顶层窗口，iframe 内英语学习页收不到；其他页面靠 `AiService.loadConfig()` 每次请求实时读 translate_config（数据层）所以正常，英语学习页表单是 UI 层。修复=内联脚本补 `storage` 事件监听（translate_config/config 双键→applySyncedApiConfig，跨窗口天然派发）+ `__elExtSynced` 竞态守卫（loadApiConfig 不覆盖已同步值）；三处同步（根 html/ext html/ext js），双标签页真实跨窗口验证通过；③ **page-hero 改横向锁定**：CSS Grid（badge 整行居中 → tile 列1 + h1 列2 同排 → 副题列2 下行 → 发丝线整行居中），DOM 零改动，--sm 变体同步；④ **字标扁平修复**：Syne 大写宽扁观感差 → 字标统一 `'Plus Jakarta Sans'` 800 / -0.025em（index/fullpage/子页 hero、todolist brand、english_learning 标题五处）；⑤ 英语学习/任务清单标题对齐图标+标题同排格式（随 ③④ 统一）。**报告误报补充**：评审报告称英语学习同步"已接入"仅指 postMessage 通道存在，实际 iframe 场景收不到 |
| v0.39.0 | **全站图文标题（page-hero）体系**（参考 LOCALAI 徽标+字标牌结构，适配本应用玻璃语言）：theme.css 新增 `.page-hero` 组件（56px 渐变图标砖 + 双色字标 + 功能副题 + 72px 渐变发丝线，`--sm` 修饰类 48px/30px 用于子页，注意须与基类并用 `class="page-hero page-hero--sm"`）；index/fullpage 升级大 hero（工具箱砖 + 副题含模块清单）；6 子页头替换为 `--sm` hero 且 **glyph 与功能匹配**——邮件总结=信封、AI 解析=闪电、AI 提示词=双星、工作报告=文档+柱图、微信工具=聊天气泡、任务清单 topbar 品牌区=mini-hero（conic 圆点→工具箱渐变砖+实色字标）；english_learning 卡内标题升级（书形图标→44px 渐变砖、字标实色化修复 `--header-gradient` 首色深底不可读通病）；sidepanel 头部补品牌渐变发丝线；ai-panel.css 删除旧 `.header` 规则（与组件冲突）。**教训**：JS `String.replace` 替换串中 `$6` 被解析为捕获组引用导致字面量残留，批量模板替换须转义 `$$` 或避免 `$` |
| v0.38.0 | **《页面设计评审报告》十项全量落实**：① theme.css 全局层——语义刻度令牌（`--radius-xs..pill` 6 级圆角 / `--sp-1..8` 间距 / `--shadow-1..4` 高度（`html[data-mode=light]` 自动减重）/ `--glow-brand/cyan/green` 语义光 / `--dur-*`+`--ease` 动效 / `--fs-*` 字号 / `--h2-*` 标题令牌 / `--ink-on-accent`）+ 全局 `:focus-visible` 键盘焦点环（`!important` 兜底页面级 `:focus{outline:none}`，WCAG 2.4.7）+ `prefers-reduced-motion` 全局降级（动画/过渡 .01ms + 停无限循环）+ `@media print` 打印基线（强制浅色面栈/隐藏屏幕装饰/玻璃→实线/防拆行/外链尾注）+ 排版微调（`text-autospace`/`text-wrap:balance`/`.num` 等宽工具类）；② 6 页标题大纲补 h2 台阶（index 模型配置/翻译历史、workreport/email/ai_parse/ai_prompts 的 h3→h2 + `.settings-header h2` 选择器、todolist 指南 h4→h3）；③ 字体统一：index/fullpage/popup 去 Sora 全走 `--font-display`（Syne），english_learning 补 Syne；④ english_learning 去 Tailwind 色（#059669/#DC2626/#EA580C/#047857 等 8 处→`var(--green/--red/--orange)`+color-mix）；⑤ ai_parse `#1a1a1a`→`var(--ink-on-accent)`；⑥ wechat_schedule 32 处内联样式→工具类（`.w-full/.row-center/.hint-text/.panel-flush-*` 等 21 类；12 处 `display:none` 初始态保留——JS 用 `style.display=''` 恢复，改类会破坏）+ 去本地 `--green` 覆盖 + catchup 标签色令牌化；⑦ todolist 删除错误的 `rgba(var(--primary-rgb,80,120,220))` 猜测回退 + 5 处裸黑阴影→`--shadow-*`；⑧ workreport/email/ai_parse/ai_prompts 断点补齐（1180 平板档 + `hover:none` 触屏降级 + settings-grid `auto-fit`）；⑨ 新建 `ai-panel.css`（双副本）抽取 ai_parse/ai_prompts/email_summary 三页 57 条字节级相同规则（~9.6KB），加载顺序 theme.css→ai-panel.css→页面 `<style>`。**报告误报记录**：email_summary 字体加载并非缺陷（根目录 email_summary.js 已有 gfAsync→media 兜底）；ai_parse `#1a1a1a` 实为橙底 chip 深色文字（已令牌化）。⑩ **index/fullpage 页头重设计**（用户反馈巨型发光标题难看）：`clamp(2.15rem,7vw,4.4rem)` 70px 巨题 + 双层霓虹光晕 → 紧凑品牌锁定（40px 渐变图标砖 + `clamp(1.55rem,3vw,2.1rem)` 标题 + 缩小徽章），theme.css `.header h1` 光晕收敛为单条 `drop-shadow(0 2px 12px var(--primary-a15))`，页头高度 244px→127px，内容首屏可见；⑪ **标题体系专家优化**（四表面统一）：双色字标 `<span class="wm-accent">AI</span> Tool Box`——仅强调词走 `--btn-gradient` 渐变、主体实色 `--text-strong`（修复整词渐变在深色主题下 `--header-gradient` 首色近黑致 "AI" 不可读），theme.css `.header h1` 改实色 + 新增 `.wm-accent` 全局规则；品牌图形统一为工具箱渐变砖（popup 地球线标→28px 砖、sidepanel 地球 glyph→工具箱 glyph，与 index/fullpage 同款）；眉标规格归一 0.66rem/1.2px/text-dim（pane-label 0.72→0.66、popup header-tag 字距 1.5→1.2px opacity 0.6→0.75）；`.tab-header` 为 index 死 CSS（无标记使用，仅记录未删）。**遗留**：index 21 层选择器压平（报告自身建议避免大重构） |
| v0.37.0 | **灵感库设计体系落地（全站分批改版第 1 批）**：新增 5 套主题（源自《网页设计灵感参考库》五套配色，**色值经提亮调饱和以匹配本应用玻璃拟态+辉光语言**）——深色 夜曲 Nocturne（`#0B0E14`×晴空蓝 `#4D9FF8`×薄荷青 `#3FD6B4`）/ 鎏金 Navy（宝石海军蓝 `#0D1F35`×香槟金 `#F2C94C`，`--primary` 首次用作金色）/ 极光 Aurora（深紫 `#170E30`×电光紫 `#B57BFF`×玫粉 `#FF8FB8`×薄荷 `#4FE3C1`），浅色 书斋 Study（米白纸感 `#FDF8F1`×翡翠绿 `#2F8C67`×活力陶土 `#D98A54`）/ 晴空 Sky（纯白×清透天青 `#0E9FD8`）；主题总数 12 款（5 浅+7 深）。任务清单页布局重设计：统计胶囊升级为 **Bento KPI 指标卡**（灵感库 demo-02 范式：3px 左色条 蓝/青/紫/绿轮换 + JetBrains Mono 等宽大数字 tabular-nums + 大写眉标 + 蓝→紫渐变进度条 1s cubic-bezier(.2,.8,.2,1) 缓动 + 语义副行 今日x/y·逾期n·高优先级n·完成率）；品牌区改 conic 渐变圆点 + 英文大写眉标（TODO · KANBAN BOARD）；日期/时间/计数 chip 全面等宽化；引导编号等宽；新增 `--font-mono` 页面变量与 Google Fonts JetBrains Mono 引入；`updateStats()` 重写为 KPI 填充（今日/待办/进行中/已完成 + 逾期/高优先级/完成率统计）；看板交互与数据模型零改动 |
| v0.36.0 | **新增第 7 款主题「轨道 · Orbit」**（`lf-orbit`，深色）：配色取自 ML 监控面板风格——深空蓝黑底（`#0A0E14`/卡 `#11161E`）× 电光青主色（`#2FC6E8`）× 琥珀辅助色（`--accent2/--orange #F5A623`）× 珊瑚红/薄荷绿状态色；扁平卡片 + 极细中性描边（`--glass-border 7%`），去玻璃弥散（`--orb-opacity 0.05`/`--card-border-glow 0`/噪点 0.03）；`--accent2` 首次用作琥珀（看板中优先级标签、MD 按钮随之变琥珀色）；注册点：theme.css 变量块 + `.swatch-lf-orbit` 色板 + theme.js 深色组/`DARK_THEMES`（双副本，theme.js 仅注释差异、theme.css 字节一致） |
| v0.35.0 | **任务清单看板质感精修**（与 v0.33.0 云同步抽屉设计语言同源）：渐变标题（`--header-gradient` clip text）+ 渐变品牌/弹层图标砖（`--btn-gradient` + 发光）+ 列顶状态色渐变发丝线（`.kb-col::before`）+ 状态色图标砖/计数胶囊 + 卡片左侧优先级渐变条（`--kb-pri` 自定义属性，已完成列绿色）+ `--glass-shadow` 分层玻璃阴影 + emoji 图标砖 + 标签/chip 彩色内描边（`color-mix`）+ 拖拽倾斜 1.5° + 筛选激活渐变填充 + 按钮 `background-size:170%` 渐变扫掠 hover + 首次渲染卡片入场瀑布动画（`renderBoard({animate:true})` 仅初始调用，后续刷新不重播）+ 空列状态收件箱图标 + 呼吸虚线框 + 弹层标题渐变发丝线/关闭按钮旋转微动效 + 定制滚动条统一；双副本同步，CSP 差异仍为 2 处 |
| v0.34.0 | **任务清单看板化重设计**（参考 Roadmaps Board 视图）：`todolist.html/js` 双副本整体重写——四列看板（待办/进行中/已完成/已暂停，列头状态图标+计数+列内添加）+ HTML5 拖拽换列（拖入已完成列同步 `completed=true`）+ 卡片结构（emoji 图标/标题/描述/日期逾期红标/时间/优先级彩色标签/✓Google/✓ICS 徽标/悬浮快捷操作）+ 顶栏统计胶囊（今日进度小圆环）与筛选（全部/今日/高优先级）；数据模型新增 `status/desc/icon` 字段，加载时自动迁移旧数据（`completed`→`done` 其余→`todo`，`completed` 与 `status` 持续双向同步，AI Parse 旧格式任务自动落入待办列）；KPI 统计精简为顶栏胶囊、Markdown 导入导出/Google Calendar/ICS/Apple 提醒/同步指南全部保留收进顶栏与弹层（新建/编辑、设置、MD 导入三弹层）；存储键不变 `td_todo_items`/`todo_cal_config`，Google Drive 云同步机制零改动；todolist 两副本 CSP 差异收敛为 2 处（字体行 + JS prelude，无 inline onclick） |
| v0.33.0 | **云同步抽屉质感升级**：`cloud-sync.js` 重构为主题自适应玻璃拟态（渐变头部/状态胶囊圆点/强调条分区/卡片字段/渐变按钮+微动效/快照图标/定制滚动条/transform 滑入）；修浅色主题输入框按钮偏暗（`--bg-card`→`--bg-card2`），6 主题明暗均适配 |
| v0.32.0 | **云同步入口统一**：删除微信工具页内联云卡片+目录模态（~200 行），`data-sync.js` 取消微信页胶囊排除，全页面统一用 `cloud-sync.js` 抽屉；「一键拉起服务」按钮挪入服务连接区，wechat_schedule.js 仅留精简 `bindWake()`。云同步 UI 单一来源 |
| v0.31.0 | **全模块云同步抽屉**：新增自包含 `cloud-sync.js`（右侧滑出，☁ 胶囊触发），把 Drive 路径/目录浏览器/自动备份/立即备份/恢复/快照/导入导出/开机自启带到 index + 6 模块页（13 文件双副本），各页无需跳微信工具页即可管理同步；微信页保留内联卡片（同 API 两视图）。详见 §3.15 |
| v0.30.0 | **跨平台化**：服务本体 SendLock(msvcrt/fcntl 双实现)、autostart 按 OS(schtasks/launchd/systemd-user)、`start_wx_scheduler.sh`、`/api/status` 报 platform+reader_available；发送通道按系统选默认(win=psauto已验证 / mac=macauto osascript / linux=linuxauto xdotool，后两者实验性待真机)；wx_reader 非 win 平台守卫给主力机/局域网指引；各页云同步状态 chip(data-sync.js 注入)；Linux 无官方 Drive 客户端→同步以 Win/Mac 为主。详见 §3.14 |
| v0.29.0 | **数据与云同步**：`sync.py`（Drive 文件夹镜像：自动备份去抖+每日快照×14+latest；备份=浏览器数据+微信数据；**永不含 API Key/口令**，e2e 零泄露断言）+ `data-sync.js` 注入 16 页静默推送 + 微信工具页「数据与云同步」卡片（路径试写/开关/立即备份/快照下载恢复/导入导出）；**服务自启**：开机计划任务注册（launch_hidden.vbs GBK+CRLF）+ 可选 native host 一键拉起（install_native_host_win.bat）；**移除热点雷达**（模块 9→8，§3.9 改为同步体系说明）；e2e 44 项；manifest 0.29.0 |
| v0.28.0 | 微信工具新增**聊天记录 AI 总结**（wx_reader 本地解密读取 + 时间窗口 + 页面端 AiService 三段式总结 + 总结记录服务端存储/复制/微信格式）；发送历史支持单条删除与清空（条目 id 自动迁移）；模块更名「微信工具」；e2e 扩至 30 项；真机验证中文会话名读取；manifest 0.28.0 |
| v0.27.0 | 微信定时消息换引擎 + 语义对齐 wxtimer：默认通道改 `psauto`（系统 PowerShell UIA/键盘驱动，移植 wxtimer 的 WeChatAuto.ps1——哨兵剪贴板回读校验/前台断言/锁屏与登录窗识别/首次发送倒计时/绝不按 Esc，**零 pip 依赖**；wechatauto 降为可选=联系人列表）；调度补 monthly/yearly（clamp、2-29 闰年）、占位符 {target}{date}{time}{note}、附件 files、补发窗口 catch_up_minutes（超窗放弃留痕）、同点连败 5 次放弃、发送互斥锁、sent_count；API 新增 doctor/probe/dryrun；页面新增环境体检/演练按钮与放弃/演练徽章；真机 doctor 验证通过（微信 4.1.13.65），真实发送待用户开窗口后演练；e2e 扩至 19 项；bat 重写为三步零依赖（含 findstr 误报修复）；manifest 0.27.0 |
| v0.26.0 | 新增第 9 模块「微信定时消息」：管理页两副本 + index Tab + Side Panel Tab 9 + Popup 按钮；`wechat_scheduler/` 纯标准库服务（REST API + 秒级调度 + 开机补发 + 局域网静态托管 + `--mock`）；任务存服务端 data/*.json 不走记录同步体系；⚠️ 非官方自动化有封号风险、关机期间不发送只补发；tests 双脚本；（wcferry/wechatauto 通道均被 v0.27.0 的 psauto 取代） |
| v0.25.11 | 四个模块（工作报告/邮件总结/AI 解析/AI 提示词）新增「微信格式」一键转换（共享 `markdown.js` 的 `markdownToWechat`，保留 emoji + 清除微信方框字符 + 代码块不缩进）；智能翻译原文输入框新增复制按钮（网页 + 扩展弹窗/全屏页/侧栏）；修复工作报告「输出语言选 English 却输出中文」（配置同步把 `config.outputLang` 重置为 zh 且不回写下拉框 → 现以界面下拉框为准，同步只更新连接信息并保留语言偏好）；修复粘贴按钮每次都弹剪贴板授权框（扩展声 `clipboardRead` + content.js `read-clipboard` 桥 `execCommand('paste')` 代读；网页未授权时降级聚焦 + Ctrl+V，绝不触发授权框）；Popup 新增「打开本地网页版」入口（路径可配置 + 未开文件访问权时给指引）；页面初始化加 `request-config` 握手修首开配置竞态 |
| v0.25.10 | 修复划词开关失效：侧边栏/`AiService.saveConfig`/网页设置桥等**局部保存整替换 `chrome.storage.config`**，抹掉 popup 写入的 `enableSelectTranslate`（判定 `!== false` 默认开启 → 图标"复活"，sourceLang/targetLang 同丢），全部改「读取-合并-写入」；修复严格 CSP 站点划词「Failed to fetch」：content.js 页面上下文直连 fetch 受页面 CSP `connect-src` 约束，改经 `linguaflow:proxyFetch` 桥由 background 代发，`unwrapProxy` 分层错误诊断（归一化/推理门控/400 去参重试保留）|
| v0.25.9 | 英语学习长内容模式重设计：材料模式提示词改返回 `{translation, words}`（全文中文翻译 + ≤20 较难词汇），结果区 = 全文翻译卡 + 词汇卡（词头喇叭按钮一键朗读，`resultContent` 事件委托）；**历史条目改存结构化解析结果**，恢复走 `displayResult` 与学习时一致（修复恢复显示原始 JSON 串），旧格式按 `{fallback}` / 原文 Markdown 兜底兼容；md/html 导出改结构化生成（删 htmlToText/extractText/extractSection/extractExamples 死函数）；修复「清空所有」误删 `learningHistory` + 清空经 `elRelayRecord` 同步防 chrome.storage 复活；「清空所有」无确认弹窗 |
| v0.25.8 | 热点雷达切换 Tavily 检索链（AI 提取 3-5 关键词 → Tavily 新闻搜索 → 三维度打分归类 ≤10 主题，输出标题/摘要/来源/热度）；新增 hn_tavily_key 设置区并入全端同步（16 键）；热榜聚合与必应层退役；Tavily CORS 开放网页直连无需扩展 |
| v0.25.7 | 英语学习支持长材料输入：>4 词自动切材料模式，提取关键词汇（≤15 个）逐词生成学习卡片；历史显示短标签、点击恢复全文；两副本同步 |
| v0.25.6 | 邮件总结恢复一次性输出（撤销 v0.25.5 流式逐行上屏，应用户反馈）；非流式请求带耗时提示与直连取消；流式基础设施保留休眠；其余兼容性修复（buildUrl/推理门控/SW 保活/错误诊断）全部保留 |
| v0.25.5 | 修复邮件总结超长 PDF「API 服务无法访问」：全链路改 SSE 流式（proxyFetchStream + 桥接长端口分片 + 180s 空闲超时 + 取消按钮 + 非流式降级）；**修复扩展端邮件总结无法加载文件**（english_learning storage 适配器把对象裸写 localStorage 毒化共享 origin → 各页面顶层 JSON.parse 崩溃；已改序列化写入 + 各模块容错解析）；全模型兼容统一（buildUrl/isReasoningModel/400 去参重试推广到智能翻译/工作报告/英语学习/扩展弹窗后台/划词/全屏页）；修复 english_learning textAsync、hotnews ext pr.text、5 处扩展页 CSP inline onload；index.html 设置面板新增「获取模型列表」；manifest 版本 0.20.0→0.25.5；新增 tests/stream-and-url.test.mjs、tests/pdf-parse.test.mjs |
| v0.25.4 | 修复邮件总结超长 PDF「桥接请求超时」：代理桥页面侧超时 120s → 600s（两份 ai-service.js 同步）；真实浏览器实测**证伪**「MV3 SW 30s 空闲被杀」假设（45/300/420s 均存活），未加保活代码；更正「阿里云端点无 CORS」文档错误（仅 Token Plan 网关如此，千问标准 compatible-mode 实测 CORS 开放）；新增 `tests/`（超时守卫 + 长请求 e2e） |
| v0.25.3 | 修复刷新后同步记录消失：content script 改为 document_start 注入 + 启动拉取 15 个同步键写入 localStorage（扩展为权威源）；智能翻译历史 flag/time 归一化 |
| v0.25.2 | 三端实时同步补全：AiService.onRecordSync 统一监听 API + 工作报告/邮件总结/英语学习/AI 解析/AI 提示词全部接入实时刷新 |
| v0.25.1 | 修复 iframe 页面记录反向同步（14 处中继改发 window.top）+ 各模块历史记录「导出」按钮（JSON 下载） |
| v0.25.0 | 记录全端双向同步：background 映射表（chrome.storage↔localStorage 键）+ content.js 中继 + 各适配器反向汇报；任务清单/热点雷达/翻译历史实时刷新，其余模块落盘同步 |
| v0.24.2 | 代理桥全模块覆盖：index.html 智能翻译 / 工作报告 / 邮件总结 / 英语学习的独立 fetch 全部接入 AiService.proxyFetch（返回值 Response 兼容 ok/status/text()/json()），Token Plan 等无 CORS 端点在网页版全模块可用 |
| v0.24.1 | 修复卡片刷新报错：refreshCard 误将 fetchPool 返回的池对象传入 mergePools（已改用 .items 并加 Array.isArray 防御） |
| v0.24.0 | 热点雷达「全网搜索」升级：UApi 板块扩至 14（+虎扑/微信读书/掘金/澎湃）+ 新增必应搜索层（按提示词实时搜索 www.bing.com/search?format=rss，经扩展桥免跨域，失败降级纯热榜） |
| v0.23.2 | 修复热点筛选空结果：候选池改为 60s 综合榜 + UApi 全板块并行合并（含 IT之家/36氪 垂直板块，实测 124 条/10 板块）；空数组优雅呈现（不再报格式异常）；JSON 尾逗号容错 |
| v0.23.1 | 修复 iframe 内页面代理桥不可用：桥消息改发 window.top（content script 默认仅注入顶层），content.js 以 e.source 精准回包；端到端验证通过 |
| v0.23.0 | 配置全端双向同步（网页保存经 content script 中继写 chrome.storage）+ 网页版跨域代理桥（无 CORS 端点经扩展 background 代理，Token Plan 网页版可用）+ 热点雷达设置卡合并 + 热点相关性强化（宁缺毋滥 + reason 字段） |
| v0.22.3 | 热点雷达适配阿里云 Token Plan 等专有网关：「获取模型列表」自动补全（/models）+ 分场景错误引导；确认 Token Plan 无 CORS 头（网页版不可直连，仅扩展可用），模型 ID 需用网关专属名（qwen3.6-flash 等） |
| v0.22.2 | 热点雷达内置 API 配置区（独立打开可用，AiService.saveConfig 双写 translate_config/chrome.storage 全页互通；未配置自动展开 + 保存后自动重试失败卡片） |
| v0.22.1 | 修复网页版热榜抓取失败（vvhan 失效）：数据源重建为回退链（60s 分板块热榜 CORS 直连 → UApi 直连/代理 → 60s 日报兜底） |
| v0.22.0 | 新增「热点雷达」模块：卡片式全网热点 Top 10（热榜聚合真实数据 + AI 按提示词筛选归类），网页 Tab 8 / Side Panel Tab 8 / Popup 入口 |
| v0.21.0 | todolist Dashboard 重设计 + english_learning 重设计（两份副本 CSS 统一 + JS 分叉消除 + 玻璃立体感补齐）+ 容器宽度统一 1400px + sidepanel.css 单层重写（令牌全量映射主题）+ README_EN 同步至 v0.21.0 |
| v0.20.0 | 品牌升级为 AI Tool Box + Sora 字体 + Midnight 夜曲重设计 + workreport/todolist/english_learning/sidepanel 视觉重构 |
| v0.19.8 | 划词浮窗与右键菜单细节修复 |
| v0.19.7 | 英语学习输入区边框/拉伸修复 |
| v0.19.5 | 英语学习宽度统一与暗色边缘修复 |
| v0.19.0–0.19.4 | 6 款极简主题体系落地（`lf-*` + data-mode 明暗分组） |
| v0.18.0 | Side Panel 现代极简重设计 + 配置同步修复 |
| v0.17.0 | 新增 AI 解析 / AI 提示词，集成 TaskFlow 功能 |
| v0.16.1 | 修复侧边栏无法设置主题（theme.js 放开 sidepanel 排除） |
| v0.16.0 | 新增 Chrome Side Panel（Manifest V3，`minimum_chrome_version: 114`） |
| v0.15.0 | 全站 Premium UI 重构（深邃分层暗黑背景 / 玻璃拟态升级 / Syne+Jakarta 字体） + 暗色去眩光 |
| v0.14.0 | Catppuccin 12 主题重建 |
| v0.13.0 | 六主题色彩世界重建 + 生产 hardening + 质感 polish |
| v0.12.0 | 邮件总结模块 + PDF 解析 + 超长内容自动截取 |
| v0.11.0 | 多主题系统 + 视觉重塑 |
| v0.10.0 | 任务清单 Markdown + Apple 提醒事项导入 |
| v0.9.0  | 英语学习助手 |
| v0.8.0  | 工作报告 + 任务清单 + IIFE 模块化封装 |
| v0.1–0.7 | 基础翻译、Chrome 扩展、划词翻译、全屏模式 |

> ⚠️ `agent/mika/*` 分支是 agent 工作分支，**不要直接在上面长期开发**。每个任务会产生新分支，功能稳定后合并到 `master`。

## 5. 开发须知

### 5.1 测试扩展
1. `chrome://extensions/` → 开启开发者模式
2. 「加载已解压的扩展程序」→ 选 `chrome_extension/` 目录
3. 修改代码后在扩展卡片点「重新加载」
4. 本地文件（`file://`）方式打开的页面需要在扩展管理页勾选「允许访问文件网址」

### 5.2 修改清单（常见坑）
- **改了主题/配置同步** → 必须同时验证：弹窗、全屏页、侧边栏、各 iframe 子页面（含 AI 解析 / AI 提示词）
- **改了 `ai-service.js`** → 网页版和 `chrome_extension/` 下的是两份独立副本，**必须同步修改**
- **改了 iframe 子页面** → 网页版和扩展版各自有一份，注意同步
- **Google Fonts** → 侧边栏已移除依赖；网页版仍加载，但用了 `preconnect` 非阻塞
- **MV3 CSP** → Chrome 扩展不允许内联 `<script>`，所有 JS 必须外部文件（`english_learning.js` 就是这么来的）
- **manifest.json 权限** → `sidePanel` 权限 + `minimum_chrome_version: 114` 必须同时存在；v0.25.11 起新增 `clipboardRead`（原文粘贴免授权，见 §3.11）——**新增/修改扩展权限后必须提醒用户在 `chrome://extensions` 重新加载扩展**
- **`markdown.js`** → 根目录与 `chrome_extension/` 两份副本逐字节一致，新增/修改共享渲染或转换函数（`renderMarkdown` / `markdownEscapeHtml` / `markdownToWechat`）必须同步两份
- **新增「微信格式」支持的页面** → 见 §3.11 的接入清单（按钮 + 区域 + `.wechat-*` 样式 + 三个 JS 函数模式），根目录与扩展副本同步
- **剪贴板相关改动** → 勿在网页版直接调用 `navigator.clipboard.readText()`（`file://` 每次弹授权框），走 §3.11 的桥/降级路径
- **同步相关改动（v0.45.0 起）** → ① 改 `manifest.json` 任何字段（含 `content_scripts.all_frames`、新增权限）都必须提醒用户在 `chrome://extensions` 重新加载，否则表现为"改了没生效"；② 新增带前缀存储键的页面（`wr_`/`td_`）时，`onRecordSync` 已按 `[key, 'wr_'+key, 'td_'+key]` 匹配，别再退回单键比较；③ **顶层帧（index.html）写 localStorage 不会触发本帧 storage 事件**，其自身数据要同步必须订阅 `record-sync` postMessage；④ 任何页面启动引导都**不得**把本地 localStorage 无条件推盖 chrome.storage（会用旧副本吃掉网页端新记录），一律以 chrome.storage 为权威、仅缺键时迁移
- **输入框与其邻侧按钮** → 按钮点击默认会抢焦点，中文输入法**未上屏的合成内容会被浏览器丢弃**（表现为"一点按钮输入就没了"）。输入框附近的按钮统一加 `mousedown → preventDefault()`；HTML 内联属性仅限网页版，扩展页面必须用 `addEventListener`（MV3 CSP 禁内联处理器）
- **新增/改动历史导出** → 按 §3.17 的清单接（复选框 + 全选 + 导出 MD/HTML + 列表点击委托首行守卫 + 重绘复位全选）；⚠️ 不要恢复已删除的"导出全部 JSON"按钮
- **`markdownToWechat` 改动后** → 用含宽表格/多行引用/加粗中英混排/代码块的样例实测输出，重点看表格列是否对齐（Unicode 粗体的宽度归类最易出错）
- **改阴影 / 立体感（v0.47.3 起）** → 只动 `theme.css` 令牌，别在页面里写死阴影：① 第 8 节 `:root` 的 `--shadow-1..4`（三层色相阴影，`var()` 回退必须写成三元组 `var(--shadow-tint-rgb,15,23,42)`）；② `html[data-mode="light"|"dark"]` 两块的 `--bevel-top`/`--bevel-bottom`/`--inset-field`/`--vignette`；③ 第 8b 节的控件（8b.1）/浮层（8b.2）/内容面（8b.3）类名清单——**新增"要有体积感"的控件类名加进 8b.1**。详见 §3.4.2
- **清理工作区（交接口径）** → 可删 `.impeccable/`、`.zcode/`、`wechat_scheduler/__pycache__/`、`wechat_scheduler/*.log`、`wechat_scheduler/wechatauto_logs/`（运行时/agent 产物，已 gitignore）；**`wechat_scheduler/data/` 是用户数据，永远不要删**（微信任务/发送历史/AI 总结/云同步设置）；`node_modules/` 是 e2e 测试依赖（playwright-core），删了要重装才能跑 `tests/*.e2e.mjs`
- **英语学习句子模式（v0.47.0 起）** → 分诊在 `english_learning.js` `learnWord()` 内，靠 `countWords()` / `countSentences()` 判定（纯标点不计词；缩写/小数/省略号不算句末——**别退回 `split(/[.!?]/)` 的朴素写法**，会把含 `Mr.`/`U.S.` 的长句误判成多句丢进材料模式）；50 词分界驱动提示词 `isShortSentence` 与结果卡 `displayResult(result, meta)` 的模式回显，两者必须同源；`countSentences` / 提示词 / 渲染三处任一改动都要同步根目录与 `chrome_extension/` 两份副本

### 5.3 测试脚本
```bash
# 语法检查所有根目录 JS
for f in *.js; do node --check "$f" || echo "FAIL: $f"; done

# 语法检查扩展 JS
for f in chrome_extension/*.js; do node --check "$f" || echo "FAIL: $f"; done

# JSON 校验 manifest
node -e "JSON.parse(require('fs').readFileSync('chrome_extension/manifest.json','utf8')); console.log('OK')"

# 代理桥超时守卫（虚拟时钟，毫秒级，无需浏览器）
node tests/bridge-timeout.test.mjs

# URL 归一化 + 流式通道单测（SSE 分块/桥接分片/取消/降级，虚拟沙箱）
node tests/stream-and-url.test.mjs

# PDF 解析管线（用页面同一份 pdf.min.js 解析样例 PDF）
node tests/pdf-parse.test.mjs

# 总结模板单测（25 套清单/正文/契约/17 语言表/map-reduce/取消快路径/双副本一致）
node tests/summary-template.test.mjs

# Markdown 导出渲染单测（SVG 放行/净化/表格/mdToHtml 壳/双副本一致）
node tests/markdown-export.test.mjs

# 附件处理单测（150MB 上限/PDF+Office 提取/三页接线/双副本一致）
node tests/attachment.test.mjs

# 主题协议单测（3 款注册/9 删除 id 零残留/兜底迁移/变量超集/WCAG 分级/控件精修层/双副本一致）
node tests/theme.test.mjs

# 用 git 旧版对照，确认该测试真能捕获回归（预期报红，exit=1）
git show HEAD:ai-service.js > /tmp/ai-service-old.js && SVC_PATH=/tmp/ai-service-old.js node tests/bridge-timeout.test.mjs

# 真实浏览器验证 SW 长时间在途 fetch 存活（会打开可见窗口，默认延迟 45s）
node tests/bridge-long-request.e2e.mjs
DELAY_MS=420000 DEADLINE_MS=470000 node tests/bridge-long-request.e2e.mjs
```

> `bridge-long-request.e2e.mjs` 依赖本机 playwright chromium（详见 §6 环境说明）；加载未打包扩展必须**有头模式**。

## 6. 已知问题 / 待办

### 国产模型接入缺口（2026-09-03 排查「桥接请求超时」时发现）

- [x] **URL 地址归一化覆盖全模块** — v0.25.4 给 email_summary 接入 `buildUrl`；v0.25.5 推广到剩余全部 AI 调用点（index.html 智能翻译 / workreport ×2 / english_learning ×2 / fullpage / background / content），另拆出 `normalizeBaseUrl()` 供 `/models` 复用（hotnews fetchModels 与 index.html 设置面板「获取模型列表」均已接入）。
- [x] **推理模型参数自适应覆盖全模块** — v0.25.4 email_summary 已接入（本条原文「全仓库无任何模块调用」自该提交起过时）；v0.25.5 全部剩余调用点统一接入 `isReasoningModel` 门控 + 「400 报错含 temperature 则去参重试一次」（含 background/content 内联的 `lfIsReasoningModel` 副本——**修改 REASONING_RE 时两处内联副本需同步**）。仍需注意：正则按模型名子串匹配，GLM 系等以参数开思考的模型不在列（它们接受 temperature，不会 400；遇到拒绝 temperature 的新模型靠 400 重试兜底）。
- [x] **「获取模型列表」进入主设置面板** — v0.25.5 index.html API 设置面板已加（经 proxyFetch，Token Plan 网页版可用）；扩展弹窗/侧边栏设置面板仍未加（低优先）。
- [ ] **Token Plan 专属网关的真实 host 仓库内无记录** — 各处注释与 README 只出现「阿里云 Token Plan」这个名字，从未写出 Base URL，导致无法实测其 CORS 与响应特征。宜在 README 提供商表补一条真实地址（脱敏 Key）。
- [x] **微信定时消息真机发送已闭环（v0.27.0，2026-09-13）** — 微信 4.1.13.65 真环境：`/api/doctor` 通过（含**托盘隐藏窗自动还原**，修复 wxtimer 上游 IsWindowVisible bug 后）；真实发送「副卡simon」成功（keyboard 模式，剪贴板回读校验通过）。一次性任务失败不再直接停用（保持启用由重试上限控制放弃）；启用过期 once 任务给明确中文报错。

### 测试环境

- [ ] `tests/bridge-long-request.e2e.mjs` 依赖本机 playwright chromium（当前：playwright-core 1.62.1 + `ms-playwright/chromium-1234`，Chrome for Testing 151）。加载未打包扩展须有头模式；`--load-extension` 在品牌版 Chrome 137+ 已移除，Chrome for Testing 仍支持。仓库无 `package.json`；`.gitignore` 自 v0.25.11 起已收录 `node_modules/` 与 `.zcode/`（均为本机开发/agent 产物，不随项目分发）。

### 既有待办

- [ ] **流式通道整体休眠（v0.25.6）** — 邮件总结已改回一次性输出（应用户反馈，撤销 v0.25.5 的逐行上屏），当前无任何模块使用流式；全部模块非流式，经代理桥时受 600s 总超时约束（开放跨域端点直连无此限制）。`proxyFetchStream` 与桥接分片协议保留，重启流式时可直接复用（接入范例见 git 历史 v0.25.5 的 email_summary.js）
- [ ] **模型兼容性已知边界**（详见 README「模型兼容性说明」）— 仅支持 OpenAI 兼容协议（Anthropic/Gemini 原生协议不支持）；`REASONING_RE` 按模型名匹配，按参数开思考且名字无线索的模型（GLM 系）不命中（它们接受 temperature，正常工作，靠 400 重试兜底）；发送上限 6 万字符；扫描件 PDF 需 OCR

- [x] **README_EN.md 已同步** — changelog 与功能特性已补至 v0.25.11（注意 v0.25.4 条目 EN 版缺失、v0.25.6/v0.25.9 中文条目较细，正文以中文 README 为准）；**v0.47.3 又做了一次现状订正**：版本徽章 → 0.47.3、主题条目 6 → 10 款（补 Verdant/Sky/Midnight/Orbit + 立体感令牌体系说明）、`theme.css` 结构注释同步，但 **EN changelog 仍停在 v0.25.11**（政策照旧：中文版为准，不在 EN 回填历史版本）
- [ ] **`web_accessible_resources` 未包含新页面** — `manifest.json` 的 `web_accessible_resources` 目前只列出 `fullpage/workreport/todolist/english_learning`，未加 `ai_parse.html` / `ai_prompts.html` / `email_summary.html`（扩展内部相对路径访问不需要此声明，但若未来需要从外部网页嵌入则需补充）
- [x] **`manifest.json` 版本号长期未同步** — v0.25.5 起已同步为 0.25.5（后续发版记得一并更新）
- [ ] **`ai-service.js` 双副本维护** — 网页版与扩展版略有差异（扩展版多一个 `applyConfig` 写回 localStorage 的 shim），长期看应该考虑构建流程自动同步或抽成共享模块
- [ ] **英语学习 storage 适配器遗留双写** — v0.25.5 修复了它把 chrome.storage 对象裸写 localStorage 的污染 bug，但其「localStorage → chrome.storage 复制 + 双通道监听」与 v0.25 记录同步体系存在职责重叠，长期应收敛到 AiService.loadState/saveState 统一通道
- [ ] **PDF 解析仍依赖 pdf.js 本地打包**（~1.3MB），每个 iframe 首次打开都会加载，可考虑按需动态 `import()`
- [ ] **Apple 提醒事项 URL Scheme** 仅 macOS，Windows/Linux 用户无替代方案
- [ ] **任务清单与 Google Calendar 同步** 仅实现了 .ics 下载，未做 OAuth 直连
- [ ] **灵感库全站分批改版（v0.37.0 起动）** — 设计规范源：《网页设计灵感参考库》。已完成：主题体系（**现 2 款**：奶油/鎏金，v0.60.1 起；v0.55.0 删除 9 款旧主题；历史：v0.40.0 移除书斋/鎏金/极光后为 9 款 + 新增青屿，v0.47.2 试制 6 款后全部撤下，见 §3.4.1）+ 任务清单页（Bento KPI）+ **v0.38.0 设计评审十项落实（全局令牌刻度/焦点环/降级/打印/大纲/字体统一/去硬编码/断点/ai-panel.css 抽取）**。待跟进批次：工作报告→Bento 指标面板（L2 范式：KPI 左色条+等宽数字）、英语学习→杂志多栏阅读（L3 范式：衬线词头+等宽音标+多栏正文）、邮件总结/AI 解析→结论置顶卡片流（L4 范式：渐变 TL;DR 区+等宽编号要点）、智能翻译→双语对照分栏（L1 范式：行同步高亮+术语标注）；改版时遵守库内硬规则（暗色非纯黑、对比度≥4.5:1、60-30-10、数字全等宽、动画≤400ms）
- [ ] **index.html 深层选择器压平**（v0.38.0 评审报告遗留）— 最深 21 层选择器链，报告自身建议避免大重构，待后续小批次处理

### v0.47.3 交接：待推送 / 待验收 / 清理口径

- [ ] **待推送（阻塞项）** — 本次改动（`theme.css` 立体感系统、`english_learning.js/html` 句子模式、`todolist.html`、`theme.js`、README、本文件）在工作沙箱内**无法执行 git**：pwsh / cmd / git 任何进程创建都返回 `STATUS_DLL_INIT_FAILED (0xC0000142)`。需在宿主机执行：

  ```powershell
  cd F:\gitee\translate_tool
  git status --short
  git add -A
  git commit -m "v0.47.3: 全站立体感/质感升级（主题色相阴影+立体面令牌+8b 层）；英语学习句子模式加固；主题集维持 10 款"
  git push origin master     # origin 已配置 GitHub + Gitee 双 push URL；未生效则分别 push 两个远端
  ```
- [ ] **待真机验收** — ① `node --check` 全量（根目录 + `chrome_extension/`）；② 浏览器逐主题目视（阴影浓度/立体感是否过重，调 §3.4.2 的旋钮）；③ 英语学习三例（≤50 词逐词、>50 词单句难点、历史回放词数一致）；④ 任务清单分段控件与主题面板层级。
- [x] **过程文件清理口径（本次已确认，勿误删）** — 可安全删除：`.impeccable/`（设计评审产物）、`.zcode/`（agent 计划文件）、`wechat_scheduler/__pycache__/`、`wechat_scheduler/wx_scheduler.log`、`wechat_scheduler/wechatauto_logs/`（均为运行时/agent 产物，且已在 `.gitignore` 内）。**绝不可删 `wechat_scheduler/data/`**（`tasks.json`/`history.json`/`summaries.json`/`settings.json`/`browser_state.json` = 微信任务、发送历史、AI 总结、云同步设置，属用户数据）；`node_modules/`（playwright-core）为 e2e 测试依赖，删了需重装。

## 7. 接手清单

接手本项目时，按此顺序验证环境：

1. `git pull` 拉最新 master，确认版本徽章为 v0.58.0（`chrome_extension/manifest.json` 的 `version`）
2. 浏览器打开 `index.html`，配置 API（可用 DeepSeek `https://api.deepseek.com/v1` + `deepseek-chat` 测试）
3. 依次点击 8 个 Tab，确认每个都能正常工作；在智能翻译生成一次译文、或在工作报告/邮件总结/AI 解析/AI 提示词生成一次结果后点「微信格式」，确认区域展开、内容无 `#`/`**` 残留且 emoji 正常；编辑译文/结果后区块应自动隐藏
4. Chrome 加载 `chrome_extension/`（v0.25.11 起新增 `clipboardRead` 权限，加载/更新后需在扩展卡片点「重新加载」）：
   - 点工具栏图标 → 弹窗翻译
   - 点弹窗「侧边栏」按钮或按 `Alt+Shift+L` → 侧边栏 8 个 Tab 切换
   - 在任意页划词 → 弹出翻译图标
   - 点弹窗的原文「粘贴」按钮 → 应直接粘贴且不弹剪贴板授权框
5. 在弹窗改 API 配置 → 切到侧边栏「AI 解析」，应立即使用新配置（无需刷新）
6. 切换主题（右下角面板 / 侧边栏右下角圆形按钮）→ 全部 8 个 Tab + 弹窗 + 网页版全部同步
7. 英语学习句子模式（v0.47.1）：贴一句 ≤50 词英文 → 三个卡片（句子翻译 / 句式讲解 / 单词讲解）+ 提示行应显示「句子较短（N 词）：已对句中全部 M 个单词逐一讲解…」，难点词带「难点」徽章与展开的难点讲解；再贴一句 **>50 词的单句**（可含 `Mr.` / `U.S.` / `3.14` 验证不被误判成多句）→ 应仍走句子模式、提示行显示「句子较长（N 词）：已挑选 M 个重点/难点单词讲解…」；点该条历史回放，提示行词数应与学习时一致。≥3 句的长材料仍应走材料模式（全文翻译 + ≤20 词）。
8. 三页输出语言（v0.53.0）：工作报告/邮件总结/AI 解析的输出语言下拉均应为 17 项（首项「跟随原文」）；邮件总结贴 >12000 字符 → 进度应显示「理解全文 x/y」（分块通读，而非首尾截断）；生成中点「取消生成」→ 应立即落定（toast「已取消生成」、按钮恢复）。
9. 英语学习学习卡（v0.60.2）：输入区下方「学习卡」栏切「单词卡」→ 每行一个单词 → 生成 3 张不同风格可翻面卡（正面 word/IPA/词性/中文 + 配图，背面释义/两句例句/同义/地道提示）；切「句子卡」→ 每行一句 → 正面原句 + 配图、背面译文/句型/意群拆解/同义改写；点卡片翻面、点喇叭只朗读不翻面、顶部「已翻」进度变化；卡组标题下「语速」可选 1.2/1.0/0.9/0.8/0.7/0.6/0.5×，选后顶部滑杆同步、刷新保持、卡片朗读按该速率；点历史回放应恢复同一卡组与模式；复制结果应为卡片 Markdown，导出 MD/HTML 应含卡片内容。首屏 API 配置应默认收起（点击标题展开，aria-expanded 同步）；学习结果详细讲解应为卡片网格（宽屏两列、窄屏单列；词头/长翻译/整句单词讲解跨列），学习卡 deck 仍为三列。整页 root 字级 19px（正文/标签/输入明显比旧版大）；卡片应为 **420×575 ×3 列并排**（宽屏三列；窄屏 100%×575，2/1 自适应）、句子卡 680/720，配图 210px；一个单词/句子应出 3 张不同风格卡（核心/场景/拓展或结构/场景/升级），标题字体与页面文楷一致。整页字体应统一为霞鹜文楷 + Fraunces（无 Google Fonts 请求），背面喇叭用真实鼠标点能出声且不翻面。点「学习单词」后应自动在上方生成学习卡（开关默认开），卡片图片来自 Openverse 且无图时有渐变兜底。`node tests/learning-cards.test.mjs` 应 67 项全绿。
10. 主题字体一致（v0.60.3）：在首页与英语学习页切换奶油/鎏金，h1/h2/正文/按钮的字体、字重、字距计算值应完全一致（仅配色与金边/纸纹变化；Gilt 的 em 仍为古金色）；`node tests/theme.test.mjs` 应 81 项全绿。
12. 学习卡配图（v0.60.4）：输入 3 个词点「生成学习卡」，具象词（apple / whiteboard / schedule）应出与词义相符的图，技术抽象词（aging test fixture / onboarding）应留渐变+首字母兜底而不是随便一张图；`node tests/learning-cards.test.mjs` 应 82 项全绿。
11. 微信工具聊天记录保真（v0.60.4）：重启 `wechat_scheduler` 服务后读一个近 7 天有发言的群，预览每行应为「[时间] 真实发言人: 正文」——不得出现 `wxid_`/微信号前缀，自己说的话应标自己的昵称；窗口过大时统计行应出现「⚠」提示。`python tests/test_wx_reader_clean.py` 应 12 项全绿、`node tests/wx-scheduler-mock.e2e.mjs` 应 68 项全绿。

---

**最后更新**：2026-12-17 · v0.60.4（① 微信工具聊天记录读取保真：发言人取 content 前缀 + 群成员名册、剥离账号前缀、未读全如实提示，见 §3.36；② 学习卡配图相关性门控：整词命中 + 非泛词中心词 + 宁缺毋滥 + V7 缓存，见 §3.37。发言人取 content 前缀 + 群成员名册、剥离账号前缀、未读全如实提示，见 §3.36；v0.60.3 鎏金字体与奶油一致、移除 Instrument Serif；v0.60.2 API 配置默认收起/学习结果 2 列卡片网格；主题只剩奶油/鎏金；学习卡 3 风格 × 420px 三列；卡组标题字体修复；v0.59.1 语速、v0.59.0 Fraunces/自动生成/配图、v0.58.1 字体/发音、v0.58.0 学习卡、v0.57.0 鎏金 Gilt 见 §3.35/§4）
**参考文档**：`README.md` · `README_EN.md`（changelog 停在 v0.25.11，正文随版本更新，仍以中文版为准） · `ai_summary_prompt.md` · `translate_tool_prompts.txt`
