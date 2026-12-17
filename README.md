# AI Tool Box · AI 智能翻译与效率工具集

> 基于大模型 API 的在线翻译工具，支持网页版和 Chrome 扩展，全球 30+ 语言互译，支持划词翻译。

![Version](https://img.shields.io/badge/version-0.60.4-blue)
![License](https://img.shields.io/badge/license-MIT-green)

**语言 / Language**：中文 | [English](README_EN.md)

---

## ✨ 功能特性

### 网页版

- **30+ 语言互译** — 中文、英语、日语、韩语、法语、德语、西班牙语、俄语、阿拉伯语等全球常用语言
- **灵活接入** — 支持任意兼容 OpenAI Chat Completions 接口的大模型（OpenAI、DeepSeek、通义千问、智谱 GLM/编码计划、月之暗面 Kimi、阿里云百炼 Token Plan、Ollama 等）；全模块统一 URL 归一化与推理模型参数自适应，详见「模型兼容性说明」
- **深度上下文翻译** — AI 翻译前执行 5 步深度分析（领域识别→文体判断→语气分析→受众定位→意图理解），译文更精准自然
- **原始格式保留** — 完整保留 Markdown、HTML、代码块等原始格式，翻译后自动整理排版
- **Chrome 扩展全屏模式** — Popup 右上角新增「全屏按钮」，点击后在新标签页打开完整翻译界面（无高度限制）
- **弹窗高度动态适配** — 最大高度改为 `screen.availHeight`，可拖拽到屏幕最底部
- **2 款主题一键切换（v0.60.1）** — **奶油 Cream（浅色，默认）** × **鎏金 Gilt（深色）**，中性分层背景、克制强调色点睛、苹果式文字阶梯、极细中性边框 + 柔和弥散阴影，右下角悬浮面板切换。**鎏金 Gilt** 保留墨黑暖底 × 古金 #d3ad6a × 钢青 #8fa6a3，字体设置与奶油完全一致（同一字体栈与标题字重/字距，v0.60.3 起），以金边/纸纹质感区分。v0.60.1 按反馈删除 青瓷 Celadon / 松烟 Pine / 曜石 Obsidian；此前已删除靛蓝 Iris。旧设置自动迁移到奶油或鎏金（浅色→奶油、深色→鎏金）。
- **设计系统与可访问性基线** — 语义刻度令牌（6 级圆角 / 4px 基准间距 / 4 级高度阴影 / 语义光 / 三档动效时长）；**立体感令牌体系（v0.47.3）**：4 级阴影改为「接触阴影 + 定向主投影 + 环境光遮蔽」三层结构并**按主题色相染色**（`--shadow-tint-rgb`），配合顶缘受光 `--bevel-top`、底部接触线 `--bevel-bottom`、内凹面 `--inset-field`、画布暗角 `--vignette` 四个立体面令牌，控件静置/悬停/按下三态有实体感；`:focus-visible` 键盘焦点环（WCAG 2.4.7）；`prefers-reduced-motion` 全局动效降级；`@media print` 打印基线（报告/总结页可打印归档，暗色自动回落浅色面栈）；全站标题大纲 h1→h2→h3 三级台阶与等宽数字
- **品牌化标题排版** — 主标题采用 Plus Jakarta Sans 800 字标（异步加载），双色设计（"AI"渐变强调 + "Tool Box"实色）+ 工具箱渐变图标砖横向锁定，clamp 自适应全断点
- **打字机效果** — 翻译结果逐字显示，体验流畅
- **翻译历史** — 自动保存最近 20 条翻译记录，点击即可回填
- **便捷操作** — 一键交换语言、粘贴、清空、复制原文与翻译结果；粘贴一键完成，不再反复弹出剪贴板授权框
- **快捷键** — `Ctrl + Enter` 快速翻译
- **数据本地化** — API 配置与历史记录保存在浏览器 localStorage，隐私安全
- **响应式设计** — 完美适配桌面与移动端
- **记录全端双向同步** — 网页版、Chrome 扩展弹窗与侧边栏三端的任务、卡片、各类历史记录实时互通（任一端增删改，另两端即时上屏），刷新后依然存在；AI 配置一处保存全端生效
- **历史记录勾选导出** — 智能翻译、工作报告历史总结、英语学习、邮件总结、AI 解析、AI 提示词、微信工具（发送历史 + 总结记录）共 8 处历史区域支持逐条勾选 + 全选，把选中记录导出为 Markdown 或 HTML 文件（v0.45.0 起取代原先的"一键导出全部 JSON"）
- **微信格式一键转换** — 智能翻译（网页版 + 扩展全页）、工作报告、邮件总结、AI 解析、AI 提示词、微信工具（AI 总结）的结果区有「微信格式」按钮，一键把 AI 输出转成可直接粘贴到微信发送的纯文本，并尽量还原 Markdown 预览的结构：表格转为按列宽对齐、单元格自动折行的文本表格（含表头分隔线），标题分级符号（`【】`/`■`/`▍`），多行引用转 `▎` 引用块（`> [!warning]` 转图标），加粗的英文部分用 Unicode 粗体还原，列表转 `•`、任务项转 `☑/☐`，并清除微信会显示成方框的隐藏字符
- **工作报告** — 内置工作报告生成器，支持 AI 一键总结、微信格式转换、历史记录管理、按日期筛选；总结输出语言可选 30 种（修复「选 English 仍输出中文」）；**附件输入 + 清空输入**（v0.51.1）：可选择**多个**附件（pdf/docx/xlsx/pptx/md/txt/eml 等文本类，单文件统一 150MB 上限，PDF/Office 走本地解析提取，多文件自动加文件名分界）读入编辑器并入草稿，文件名标签一键清除，输入区一键清空；**总结模板可选**（v0.56.0 起 **43 套 = scenario-templates 25 套 + 🧰 商务模板库 18 套**）：默认要点总结之外，按场景分组提供 **会议纪要 / 日报周报 / 任务提取 / 邮件总结 / 邮件撰写 5 组 × 5 套**（M1 通用纪要·全功能、D2 OKR 周报、E4 收件箱批量分诊、W3 审查/润色 8 维等）+ **商务模板库 18 套**（K1 一页纸高管摘要、K8 7 段式纪要、K15 6M 鱼骨图、K18 框架四件套等），输出结构与对应技能生成物一致（结论式标题 → TL;DR → 正文模块 → 全局待办表），选择自动记忆并随总结历史留痕；**视觉规范**（v0.56.0）：全部模板（含默认总结）统一注入精美视觉套件（SVG 封面、按内容配图、每模块 emoji、关键数字加粗、✅⚠️❗ 徽章、待办/对比/指标表格、议题独立成行且 emoji 不重复），预览与导出按富文本管线呈现
- **任务清单** — 内置任务管理模块，支持添加/完成/删除任务、优先级标记、进度统计、Markdown 批量导入/导出（含 checkbox 语法）、Apple 提醒事项一键导入（URL Scheme 点击即运行 + AppleScript 文件备用）、Google Calendar 同步、.ics 日历下载
- **英语学习助手** — 内置英语学习模块，支持单词/短语学习、句子教学（少于 50 词对句中单词逐一讲解并深入讲难点，多于 50 词重点讲难点单词，均含整句翻译与句式/时态讲解，结果卡回显当前模式与难点词数；缩写/小数/省略号不会被误判成句末）、长材料全文翻译 + 较难词汇提取（最多 20 个，逐词生成学习卡片、词头喇叭一键朗读）、AI 释义、语音发音、学习历史（与学习时展示一致）、笔记导出
- **学习卡：单词卡 / 句子卡（v0.58.0）** — 同一输入区新增「学习卡」生成栏：**单词卡**按行/逗号切词，生成可翻面的单词卡（正面大字 + 音标/词性/场景 + 中文，背面释义、两句地道例句、同义替换、地道提示）；**句子卡**按行与句末标点切句，正面读原句、背面看自然译文、句型/时态、2–4 个关键意群的拆解、语感提示与 1–2 个同义改写。宽屏 3 列 420px 并排、窄屏 2/1 自适应，点击/Enter/Space 翻面，喇叭单独朗读，顶部「已翻 x / n」进度；AI 返回严格 JSON，卡片可回放历史、复制 Markdown、导出 MD/HTML，全部颜色走主题令牌，奶油/鎏金两款主题自动适配；每个单词/句子生成 3 张不同风格卡（核心/场景/拓展；句子为结构/场景/升级），宽屏三列并排、窄屏 2/1 自适应
- **学习卡升级（v0.59.0）** — 卡片展示字体换成随包 **Fraunces 600**（更圆润、更有记忆点），整页字体收束为文楷正文 + Fraunces 展示；点「学习单词」后按输入**自动生成**单词卡/句子卡（可在生成栏开关，默认开，失败不影响详细讲解）；每张卡由 AI 给出 `imageQuery`，从 Openverse 检索 **CC0/公共领域**横图并缓存 30 天，无图时保留主题渐变 + 首字母/引号兜底。
- **邮件总结** — 新增第 5 个 Tab：粘贴邮件线程或上传本地文件（pdf/docx/xlsx/pptx/md/txt/eml 等，多选），AI 按专业规范输出四段式详细总结（主题背景/时间线表格/技术要点/风险注意点）+ 按责任方分解的 To Do List（P0/P1/P2 优先级），支持 30 种语言输出、HTML/Markdown 下载、微信格式转换、历史记录查阅与编辑；**总结模板可选**（v0.56.0 起 43 套）：默认邮件线程总结之外，同样提供 scenario-templates 25 套（会议纪要/日报周报/任务提取/邮件总结/邮件撰写 5 组）+ 🧰 商务模板库 18 套，选择自动记忆
  - **一次性输出（v0.25.6）** — 总结等待完整结果后整体渲染，不逐行上屏；等待期间显示耗时，可随时取消（直连通道）
  - **PDF 解析** — 内置 pdf.js 本地解析（附件统一上限 150MB，v0.51.1），超大文件自动处理：读取进度提示、文本预算/页数上限提前终止、逐页内存释放
  - **超长内容自动截取** — 超过 6 万字符自动保留首尾、省略中间并标注，无需手动拆分
- **AI 解析** — 新增第 6 个 Tab：经典模式（粘贴笔记/需求 → AI 抽取任务清单，可勾选后批量创建到待办，含优先级/标签/子步骤）+ 分析模式（填写需求说明或上传附件 → AI 生成结构化分析总结，支持 .eml 邮件线程自动识别），结果可复制 / 下载 Markdown / HTML / 转微信格式；分析模式可选 **总结模板**（v0.56.0 起 43 套：scenario-templates 25 套 5 组 + 🧰 商务模板库 18 套，默认「自动」= 邮件线程走专用 playbook，显式选模板时优先生效）
- **AI 提示词** — 新增第 7 个 Tab：输入粗略需求 → 生成专家级结构化提示词（含「📋 提示词」「⚠ 假设」「💡 使用建议」），支持单独复制提示词正文或全量复制、下载、微信格式转换
- **微信工具** — 新增第 8 个 Tab：① **定时发送**——定时向指定微信好友/群发送**文字 + 图片/文件**，本机 `wechat_scheduler/` 服务负责调度与发送，**默认通道零 pip 依赖**（系统自带 PowerShell 模拟点击粘贴，不注入不 hook，含剪贴板回读校验/前台断言/锁屏识别/首次倒计时/演练 dry-run），支持一次性/每天/每周几/每月/每年五种调度与 `{target}{date}{time}{note}` 占位符；关机/锁屏错过在补发窗口（默认 4 小时）内补发（「【补发】」前缀），超窗或连败 5 次放弃留痕；② **聊天记录 AI 总结**——选取个人/群聊指定时间段的聊天记录（wechatauto-replica 本地解密读取，仅本机，协议噪音自动清洗），AI 输出「📌 内容重点 / ✅ 待执行任务 / ⏰ 关键时间点」三段式总结，可选 10 种输出语言，可复制、转微信格式、下载 Markdown/HTML，总结记录服务端存储多端一致。手机浏览器开 `http://<电脑IP>:8765/` 与电脑共用。⚠️ 非官方自动化有风控风险；微信 4.x 无法核对会话标题，务必给定时对象设唯一前缀备注名——完整教程见 `wechat_scheduler/USAGE.md`
- **数据与云同步（Git 私有仓库双推 / 网盘镜像）** — 所有数据本地存储（浏览器 localStorage + 服务 data/*.json），wechat_scheduler 服务作为同步枢纽把「全模块浏览器数据 + 微信任务/历史/AI 总结」打包写入同步文件夹（自动备份去抖 5s + 每日快照保留 365 份 + latest.json）。同步通道双模：`drive_path` 指向 **Git 私有仓库克隆目录**（Gitee/GitHub 等）= 自动 commit + push 到**全部**远端（多机双推互备、后台每 5 分钟拉取、冲突本地新备份胜、git 历史即全量版本回溯）；指向普通文件夹 = 网盘桌面客户端镜像（坚果云/OneDrive/iCloud/Syncthing 任选）。新机器首次接入已有仓库时自动备份被保护性阻止（防空数据覆盖云端），按提示先「从云端恢复」；云端备份比本机新时「☁」胶囊显示「云端有更新」一键恢复。**每个模块页**（工作报告/任务清单/英语学习/邮件总结/AI解析/AI提示词/主页/微信工具）左下角「☁」胶囊点开即滑出云同步抽屉（`cloud-sync.js`）：配置同步路径（内嵌目录浏览器 + 保存即试写）、自动备份/Git 自动同步开关、立即备份、从云端恢复、快照逐个下载/恢复、导入/导出本地 JSON、开机自启。⚠️ 备份包**永不包含 API Key 与服务口令**，新设备恢复后重填一次 Key 即可；git 模式**务必使用私有仓库**；多机使用时**每台都要配 `gitee`+`github` 双远端（对称）**，单边单远端会互相看不见提交、导致推送被拒。跨平台分步配置与**首次切换平台流程**见 `wechat_scheduler/USAGE.md` §8.1/§8.2
- **微信服务免手动启动** — 微信工具页「注册开机自启」按系统注册登录自启（Windows 计划任务 / macOS launchd / Linux systemd-user，静默启动免开窗口）；装了 Chrome 扩展还可注册 native host（`chrome_extension/install_native_host_win.bat <扩展ID>`）启用「一键拉起服务」按钮，页面检测到服务未运行时经扩展原生通道静默启动
- **跨平台能力矩阵（微信工具）** — 服务本体/云同步/页面：Windows·macOS·Linux 全支持（云同步走 git 私有仓库或网盘同步文件夹，三平台行为一致；macOS/Linux 目录浏览器为原生路径）；定时发送：Windows 已验证（psauto），macOS（osascript）/Linux（xdotool）为实验性驱动需真机验证；聊天记录总结：仅 Windows 可解密本地库，其他系统经「云同步查看结果」或「局域网访问 Windows 主力机服务」使用
- **页面复用架构** — 工作报告、任务清单、英语学习、邮件总结、AI 解析、AI 提示词、微信工具 Tab 通过 iframe 嵌入独立页面，与 Chrome 扩展共用同一套代码
- **零依赖** — 纯 HTML + CSS + JavaScript，无需安装任何环境

### Chrome 扩展版

- **划词翻译** — 在任意网页上选中文字，自动弹出翻译图标，点击即可查看翻译
- **Popup 翻译面板** — 点击工具栏图标，快速输入文本翻译
- **右键菜单翻译** — 选中文字后右键选择「AI Tool Box 翻译」
- **2 款主题切换** — 与网页版共享 theme.css 主题系统（奶油/鎏金），克制配色 + 玻璃拟态质感
- **自由调整大小** — 拖拽弹窗边缘或角落自由调整尺寸，尺寸自动记忆
- **翻译不中断** — 翻译过程中 Popup 失焦关闭，后台继续完成翻译，重新打开自动恢复结果
- **翻译历史** — 自动保存最近 20 条翻译记录，点击即可回填
- **深度上下文翻译** — AI 执行 5 步上下文分析（领域/文体/语气/受众/意图），生成更精准自然的译文
- **原始格式保留** — 支持 Markdown、HTML 等格式输入，翻译后自动整理
- **划词翻译开关** — 可在设置中启用/关闭划词翻译功能
- **原文复制 / 微信格式** — 弹窗与全屏页原文区新增复制按钮；智能翻译（网页版 + 扩展全页）、工作报告、邮件总结、AI 解析、AI 提示词、微信工具（AI 总结）结果区均有「微信格式」一键转换，转出的纯文本可直接粘贴到微信发送
- **粘贴一键完成** — 原文粘贴按钮经扩展权限直接读取剪贴板，不再反复弹出「查看剪贴板」授权提示（网页版无扩展时自动降级为聚焦输入框 + `Ctrl+V` 提示，同样不弹授权框）
- **打开本地网页版** — Popup 头部新增按钮，一键在新标签页打开本地 `index.html`；页面路径可在设置面板「本地页面路径」中修改，未开启「允许访问文件网址」时给出开启指引
- **记录与配置全端互通** — 弹窗、侧边栏与网页版共享全部记录与配置：任一端产生的数据（含各模块历史）实时同步到其他端，历史支持勾选后导出为 Markdown / HTML 文件
- **语言偏好记忆** — 自动保存源语言和目标语言选择
- **邮件总结入口** — Popup 头部新增信封图标，新标签页打开邮件总结页（与网页版功能一致，含 PDF 上传与 30 语言输出）
- **Side Panel 侧边栏** — Chrome 114+ 专属侧边栏，内置智能翻译/工作报告/任务清单/英语学习/邮件总结/AI 解析/AI 提示词/微信工具全部 8 个模块，Tab 一键切换，模块懒加载不卡顿；可通过 Popup 侧边栏按钮、快捷键 `Alt+Shift+L` 或右键菜单「在侧边栏打开 AI Tool Box」随时打开
- **AI 解析 / AI 提示词** — 侧边栏新增「解析」「提示词」两个 Tab（懒加载）；Popup 新增两个入口按钮，点击在新标签页打开独立页面
- **数据与云同步** — 各模块页左下角「☁」胶囊点开云同步抽屉统一配置：同步路径（Git 私有仓库 / 网盘文件夹）/自动备份/Git 自动同步/快照恢复/导入导出；开机自启注册与「一键拉起服务」（需先跑 install_native_host_win.bat）
- **重装自动恢复（v0.50.0）** — 移除扩展后重新加载，若本机备份服务已有数据，自动把全部页面记录写回 `chrome.storage.local` 并轻提示「已恢复 N 项」；本地数据不为空时绝不覆盖（仅点「重新加载」不移除的场景不受影响）；API Key 不在备份中，恢复后需重新填写
- **微信工具** — Side Panel 新增「工具」Tab（懒加载）；Popup 新增入口按钮；任务数据存于本机 `wechat_scheduler` 服务（REST API），不经 localStorage 同步体系，多端访问天然一致

## 📸 界面预览

<p align="center">
  <img src="preview.png" alt="AI Tool Box 截图" width="800" />
</p>

## 🚀 快速开始

### 使用方式

1. 用浏览器打开 `index.html`
2. 点击右上角 **「API 设置」** 按钮
3. 填入以下配置：

| 配置项 | 说明 | 示例 |
|--------|------|------|
| **Base URL** | 大模型 API 地址 | `https://api.openai.com/v1` |
| **API Key** | 你的 API 密钥 | `sk-xxxxxxxxxxxxxxxx` |
| **模型名称** | 使用的模型 | `gpt-4o` / `deepseek-v4-pro` |

4. 点击 **「保存配置」**
5. 选择源语言和目标语言，输入文本，点击 **「开始翻译」**

### 插件配置一键同步到所有页面

在 Chrome 扩展（AI Tool Box 插件）的弹窗设置中填入 **Base URL / API Key / Model** 并保存后，配置会自动同步到所有已打开的工具页面（翻译、工作报告、邮件总结、英语学习、AI 解析、AI 提示词），无需逐页重复填写：

- **已打开的网页**：实时生效（无需刷新），设置面板自动回填并收起
- **未打开的页面**：下次打开时自动读取插件配置
- **扩展内打开的工具页**：实时监听插件存储，保存即生效

> 提示：若工具页面以本地文件（`file://`）方式打开，请在浏览器扩展管理页开启「允许访问文件网址」。
> 插件配置为全局权威来源：页面内手工保存的配置会被插件同步覆盖。

### 支持的 API 提供商示例

| 提供商 | Base URL | 模型示例 | 浏览器跨域 |
|--------|----------|----------|------------|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o`, `gpt-4o-mini` | 未实测 |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-v4-pro` | ✅ 开放 |
| 通义千问（标准 API） | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus`, `qwq-32b` | ✅ 开放 |
| 智谱 AI | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` | ✅ 开放 |
| 智谱 **编码计划**（Coding Plan） | `https://open.bigmodel.cn/api/coding/paas/v4` | `glm-4.6` 等编码计划专属模型 | 未实测（多级路径，`buildUrl` 已归一化） |
| 月之暗面 | `https://api.moonshot.cn/v1` | `moonshot-v1-8k`, `kimi-k3` | ✅ 开放（预检） |
| 阿里云百炼 **Token Plan** | 专属网关地址（**不是**上面的 compatible-mode） | 网关专属 ID，如 `qwen3.6-flash`, `qwen3.7-plus` | ❌ 未开放 |

> 任何兼容 OpenAI `/chat/completions` 接口的服务均可使用。
> 「浏览器跨域」为 2026-09-03 实测：向各端点发送 CORS 预检与带无效 Key 的实际 POST，检查响应头 `Access-Control-Allow-Origin`。月之暗面仅验证了预检。

**跨域只决定一件事：网页版要不要装扩展。**

| 使用场景 | 开放跨域的端点（DeepSeek / 千问标准 API / 智谱 / 月之暗面） | 未开放跨域的端点（Token Plan） |
|---|---|---|
| 网页版 `index.html` | ✅ 浏览器直连 | 需安装本扩展，请求经 background 代理转发（免跨域） |
| 扩展内页面（弹窗 / 侧边栏 / 各工具页） | ✅ 直连 | ✅ 直连（`host_permissions` 免跨域） |

> 经代理桥时单次请求受页面侧超时约束（v0.25.4 起为 600 秒）；扩展内页面直连无此限制。超长 PDF 总结优先用扩展内页面更稳妥。
> 注意：千问**标准 API** 与 **Token Plan 网关**是两个不同的端点，前者网页版可直接使用，后者必须装扩展。

### 模型兼容性说明（v0.25.5 起）

凡提供 OpenAI 兼容 `/chat/completions` 接口的模型，**全部 8 个模块统一可用**，由三道通用机制保障：

1. **URL 归一化** — 所有 AI 调用点统一经 `buildUrl`/`normalizeBaseUrl`：自动清理全角「：／」（中文输入法误输）、尾斜杠、误粘贴的重复 `/chat/completions`，智谱 `/api/paas/v4`、编码计划 `/api/coding/paas/v4` 这类多级路径不再 404
2. **推理模型参数自适应** — 名字含 `reasoner`/`reasoning`/`thinking`/`qwq`/`kimi-k3`/`deepseek-v4`/`o1·o3·o4` 的模型自动不发送 `temperature`/`max_tokens`
3. **400 去参重试** — 网关报错含 "temperature" 时自动去掉参数重试一次（正则漏判时的兜底）

**专属网关（Token Plan / 编码计划）只认特定模型 ID**（如 `qwen3.6-flash`），填经典名会报 Model not exist——用 API 设置面板的「**获取模型列表**」按钮自动补全（请求 `{Base URL}/models`，网页版经代理桥同样可用）。

已知边界：

- 仅支持 OpenAI 兼容协议；Anthropic `/messages`、Gemini 原生接口等不兼容协议不支持
- 所有模块均为一次性输出（v0.25.6 起邮件总结撤销流式上屏）；网页版非流式请求走代理桥时受 600 秒总超时约束——开放跨域的端点（DeepSeek / 智谱 / 千问标准 API）浏览器直连无此限制
- 发送给 AI 的内容上限 6 万字符（超长自动截取首尾）；扫描件/图片型 PDF 无法提取文本（需先 OCR）

## ⌨️ 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl` + `Enter` | 开始翻译 |

## 🛠️ 技术栈

- 纯 HTML + CSS + JavaScript（零框架依赖）
- Google Fonts（Inter + Noto Sans SC）
- OpenAI 兼容 Chat Completions API

## 📁 项目结构

```
translation_tool/
├── index.html              # 网页版应用（翻译主页面，含 8 个 Tab：翻译/报告/清单/英语/邮件/AI 解析/AI 提示词/微信工具）
├── workreport.html         # 工作报告页面（独立，与 Chrome 扩展共用）
├── workreport.js           # 工作报告核心逻辑（IIFE 封装）
├── english_learning.html    # 英语学习助手页面（独立，与 Chrome 扩展共用）
├── english_learning.js      # 英语学习助手逻辑
├── todolist.html            # 任务清单页面（独立，含 Markdown/AppleScript 功能）
├── todolist.js              # 任务清单核心逻辑（IIFE 封装，含跨页面 AI 解析任务同步）
├── ai-service.js           # AI Parse / AI Prompts 共享服务（配置读写/OpenAI 兼容 chat 调用/任务抽取/提示词工程）
├── ai_parse.html           # AI 解析页面（经典模式任务抽取 + 分析模式结构化总结）
├── ai_parse.js             # AI 解析页面逻辑
├── ai_prompts.html         # AI 提示词页面（输入需求 → 生成结构化提示词）
├── ai_prompts.js           # AI 提示词页面逻辑
├── wechat_schedule.html    # 微信工具页（定时任务 CRUD/发送历史/聊天记录 AI 总结，依赖 wechat_scheduler 服务）
├── wechat_schedule.js      # 微信工具页面逻辑（REST 客户端 + 联系人联想 + 调度表单 + AiService 总结）
├── install_url_scheme.sh     # Apple 提醒事项 URL Scheme 桥接器安装脚本
├── theme.css               # 共享主题系统（2 款主题变量集 + 各页面 UI 精修层 + 玻璃卡片/噪点/环境光等公共样式）
├── learning-cards.css      # 学习卡（单词卡/句子卡）双面翻转卡组样式（主题令牌驱动，双副本）
├── fonts/                  # 随包字体（霞鹜文楷 GB2312 子集 + Fraunces 600 展示体，双副本各一份）
├── theme.js                # 主题切换器/data-mode 明暗标记/iframe 主题同步/旧主题迁移/Markdown 预览绑定
├── data-sync.js            # 云同步客户端（各页面注入：收集 localStorage/chrome.storage 脱密后推给服务，静默）
├── markdown.js             # Markdown 渲染器（renderMarkdown / markdownToWechat，双副本）
├── md-editor.js            # Markdown 编辑器组件
├── cloud-sync.js           # 云同步抽屉（各页「☁」胶囊滑出：路径/备份/恢复/快照/导入导出/自启/Git 同步）
├── email_summary.html      # 邮件总结页面（独立，与 Chrome 扩展共用）
├── email_summary.js        # 邮件总结核心逻辑（SKILL 提示词/AI 调用/PDF 解析/历史管理）
├── pdf.min.js              # pdf.js 3.11.174（PDF 文本提取，本地打包）
├── pdf.worker.min.js       # pdf.js Worker
├── mermaid.min.js          # Mermaid 10.9.1（模板思维导图/流程图离线渲染，本地打包）
├── jszip.min.js            # JSZip 3.10.1（docx/xlsx/pptx OOXML 解包提取，本地打包）
├── ai_summary_prompt.md    # 工作报告 AI 总结提示词说明
├── preview.png             # 网页版截图
├── tests/                  # 验证脚本（无框架，直接 node 运行）
│   ├── bridge-timeout.test.mjs        # 代理桥超时守卫（虚拟时钟，毫秒级）
│   ├── bridge-long-request.e2e.mjs    # 真实 Chromium + 扩展，验证 SW 长时间在途 fetch 存活
│   ├── summary-template.test.mjs      # 43 套总结模板（清单/正文/契约/视觉套件/语言规则/优先级/双副本一致）
│   ├── rich-render.test.mjs           # 富文本视觉管线（卡片/编号章/KPI/议题标签/徽章/时间轴/导出注入）
│   ├── markdown-export.test.mjs       # MD 导出渲染（SVG 放行/净化/表格/mdToHtml 壳/双副本一致）
│   ├── attachment.test.mjs            # 附件处理（150MB/PDF/Office 提取/三页接线/双副本一致）
│   ├── office_samples/                # 手工构造的最小 OOXML 与 HTML 邮件导出测试样例
│   ├── test_scheduler_logic.py        # 微信定时：调度/校验纯函数自测（python 直接运行）
│   └── wx-scheduler-mock.e2e.mjs      # 微信定时：服务 mock 模式端到端（CRUD/定时/补发/静态托管）
├── wechat_scheduler/       # 微信工具本机服务（纯 Python 标准库，默认通道零 pip 依赖）
│   ├── server.py           # 入口：HTTP/CORS + 调度线程（补发窗口/重试上限/占位符/发送锁）+ 静态托管
│   ├── scheduler_logic.py  # 纯函数：next_occurrence（once/daily/weekly/monthly/yearly）/校验/描述
│   ├── store.py            # tasks.json / history.json 原子读写
│   ├── ps_driver.py        # Python ↔ PowerShell 驱动桥（UTF-8 JSON 作业文件，退出码表）
│   ├── wx_sender.py        # 通道统一接口：PsAutoSender(默认)/WechatAutoSender(可选)/MockSender
│   ├── wx_reader.py        # 聊天记录本地读取（wechatauto-replica 解密，时间窗口过滤，供 AI 总结）
│   ├── sync.py             # 云同步引擎（同步文件夹读写/Git 双推/每日快照/自动备份去抖/恢复/脱密/开机自启注册）
│   ├── scripts/WeChatAuto.ps1  # 界面驱动（移植自 wxtimer）：找窗口/哨兵回读校验/前台断言/倒计时
│   ├── assets/             # 示例附件（shengri.png）
│   ├── start_wx_scheduler.bat  # 一键启动（定位 Python/端口检查/出错回显日志）
│   ├── USAGE.md            # 详细使用教程（能做到/做不到、演练流程、options 校准、退出码、FAQ）
│   └── README.md           # 部署/REST API/退出码（含风险声明与维护约定）
├── chrome_extension/       # Chrome 浏览器扩展
│   ├── manifest.json       # 扩展配置
│   ├── popup.html          # 弹窗界面
│   ├── popup.css           # 弹窗样式
│   ├── popup.js            # 弹窗逻辑
│   ├── sidepanel.html      # 侧边栏入口页面（Chrome 114+，9 个 Tab）
│   ├── sidepanel.css       # 侧边栏样式（现代极简有质感设计）
│   ├── sidepanel.js        # 侧边栏逻辑（Tab 切换/懒加载/配置同步）
│   ├── ai-service.js       # AI Parse / AI Prompts 共享服务（与网页版共用）
│   ├── ai_parse.html       # AI 解析页面（Chrome 扩展版）
│   ├── ai_parse.js         # AI 解析页面逻辑
│   ├── ai_prompts.html     # AI 提示词页面（Chrome 扩展版）
│   ├── ai_prompts.js       # AI 提示词页面逻辑
│   ├── fullpage.html       # 全屏翻译页面
│   ├── fullpage.js         # 全屏页面逻辑
│   ├── content.js          # 划词翻译脚本
│   ├── content.css         # 划词翻译样式
│   ├── background.js       # 后台服务
│   ├── workreport.html     # Chrome 扩展工作报告页面
│   ├── workreport.js       # Chrome 扩展工作报告逻辑
│   ├── english_learning.html # 英语学习助手页面
│   ├── english_learning.js   # 英语学习助手逻辑（外部JS，CSP 兼容）
│   ├── todolist.html       # 任务清单页面
│   ├── todolist.js         # 任务清单逻辑
│   ├── email_summary.html  # 邮件总结页面
│   ├── email_summary.js    # 邮件总结逻辑
│   ├── wechat_schedule.html # 微信工具页面（扩展版）
│   ├── wechat_schedule.js  # 微信定时消息逻辑（扩展版）
│   ├── pdf.min.js          # pdf.js（PDF 解析，MV3 CSP 需本地打包）
│   ├── pdf.worker.min.js   # pdf.js Worker
│   ├── mermaid.min.js      # Mermaid 10.9.1（思维导图/流程图离线渲染）
│   ├── jszip.min.js        # JSZip 3.10.1（Office 附件解包提取）
│   ├── cloud-sync.js       # 云同步抽屉（与网页版共用）
│   ├── install_url_scheme.sh     # URL Scheme 桥接器安装脚本
│   ├── native_host.py      # Chrome Native Messaging 宿主（可选）
│   ├── native_host_manifest.json  # Native Messaging 注册模板
│   ├── install_native_host.sh     # Native Messaging 安装脚本
│   ├── icons/              # 扩展图标
│   └── _locales/           # 国际化文件
├── vibe_images/            # 图标源文件
├── README.md               # 中文说明文档
└── README_EN.md            # 英文说明文档
```

## 🧩 Chrome 扩展版

除了网页版，本项目还提供 **Chrome 浏览器扩展**，支持**划词翻译**。

### 扩展功能

- **Popup 翻译面板** — 点击浏览器工具栏图标，快速输入文本翻译
- **划词翻译** — 在任意网页上选中文字，自动弹出翻译小图标，点击即可查看翻译
- **右键菜单翻译** — 选中文字后右键选择「AI Tool Box 翻译」
- **2 款极简高级感主题与质感 UI** — 与网页版共享主题系统，克制低饱和配色、玻璃拟态卡片、细腻噪点背景与景深阴影
- **自由调整大小** — 拖拽弹窗任意边缘或角落调整尺寸（宽 320~800px，高 300~780px），自动保存
- **翻译不中断** — Popup 关闭后后台 Service Worker 继续翻译，重新打开自动恢复结果
- **翻译历史** — 自动保存最近 20 条翻译记录，支持单条删除和一键清空
- **30+ 语言** — 与网页版相同，支持全球常用语言
- **打字机效果** — 翻译结果逐字显示
- **划词翻译开关** — 可在设置中启用/关闭划词翻译功能

### 安装方式

1. 将 `chrome_extension` 文件夹复制到本地
2. 打开 Chrome，地址栏输入 `chrome://extensions/`
3. 开启右上角 **「开发者模式」**
4. 点击 **「加载已解压的扩展程序」**
5. 选择 `chrome_extension` 文件夹
6. 点击工具栏中的 AI Tool Box 图标，配置 API 即可开始使用

### 划词翻译使用方法

1. 在任意网页上用鼠标选中一段文字
2. 选中区域旁会出现一个紫色翻译图标
3. 点击图标，弹出翻译浮窗显示翻译结果
4. 可一键复制翻译结果

### Side Panel 侧边栏使用方法（Chrome 114+）

1. 打开侧边栏（任选其一）：
   - 点击 Popup 弹窗右上角的「侧边栏」按钮
   - 按快捷键 `Alt+Shift+L`
   - 在任意页面右键 → 「在侧边栏打开 AI Tool Box」
2. 侧边栏顶部 Tab 栏可切换 8 个模块：智能翻译 / 工作报告 / 任务清单 / 英语学习 / 邮件总结 / AI 解析 / AI 提示词 / 微信工具
3. 模块按需懒加载：首次打开的模块才加载对应页面，日常打开侧边栏不卡顿
4. 侧边栏顶部「API 设置」保存后与弹窗、全屏页、各工具页实时同步配置与主题
5. 侧边栏右下角圆形主题按钮可随时切换 2 款主题（奶油/鎏金），实时同步到各模块

## 📋 浏览器兼容性

- Chrome 90+
- Edge 90+
- Firefox 88+
- Safari 15+

## 📝 更新日志

### v0.60.4 (2026-12-17)
- **微信工具：聊天记录读取与微信实际内容对齐** — 修正「读取出来的发送人和正文跟微信里看到的不一样」：① 微信 4.x 群聊消息在本地库里的正文带「发送者账号:\n」前缀（界面上并不显示），读取现按前缀定人并剥离前缀，正文不再夹 `raymondben:`、`qiujx919:` 这类账号串；② 上游 `SenderName2Id` 按库文件 rowid 取号、消息跨分片必然串号（真机验证：同一 `sender_id` 解析成完全不同的人，且多数根本不在该群），发言人改以「content 前缀 + 群成员名册（备注优先）」为准，本人消息按 `sender_id==2` 归到你自己名下（原先被统一打成群名/会话名），1对1 会话恢复为「我 / 对方」双人对谈，引用回复单独标为「引用」；认不出的账号前缀一律保留原文，绝不吞正文。
- **读全没读全如实提示** — `/api/messages` 新增 `meta{hit,dropped,kept,scan_capped}`，扫描上限 3000→20000、返回上限 800→1500；窗口消息超出上限或会话消息超出扫描上限时，统计行直接显示「⚠ 已丢弃较早的 N 条（建议缩短时间范围）/ 超出扫描上限，更早的消息未纳入」，不再静默截断。
- **稳定性与显示口径** — 昵称查询守卫增加按实例缓存（一次群聊读取不再逐条回查 contact.db），失败结果不缓存；群号会话名改走群名专用查询（contact 副本撕裂时不再退化成裸群号）；按名称搜索联系人时昵称/备注任一精确相等即命中，显示名备注优先（与微信列表一致）。
- **英语学习·学习卡配图与词义对齐（宁缺毋滥）** — 修「配图跟单词不相干」：Openverse 是全文检索，`schedule` 会命中 F-35 战机（标题里是 scheduled）、`onboarding` 命中军舰甲板（on board）、`fixture` 命中教堂彩窗，旧逻辑还允许把查询一路退化到单个泛词（`aging test fixture` → `fixture` → 教堂灯），并把凑出来的错图缓存 30 天。现在：① **只认整词命中**（scheduled ≠ schedule），标题与 tags 分别计分；② 多词查询要求**非泛词中心名词命中且至少两个实词命中**（test/office/meeting 这类词不能当中心词）；③ 重试链只保留「≥2 个实词的相邻组合」，**绝不退化成单个泛词**；④ AI 给的 `imageQuery` 经 `saneImageQuery` 校验（含中文、超 5 词、无实词一律退回单词本身/句子实词）；⑤ 搜不到讲得通的图就**不配图**，保留渐变+首字母排版兜底；⑥ 同标题刷榜去重、择优限制在相关度前三、缓存升 V7（键含词锚定）并一次性清除 V6 里遗留的错图、并发写回改为重读合并（此前 9 张卡最后只剩 1 个缓存键）。
- **配图验证结论（真机 Openverse 对拍，跑的是发货代码本身）** — 14 组查询：9 出图 / 5 拒绝；出图与词义相符（schedule→讨论日程、whiteboard→Whiteboard Planning、apple→Apple Fruit、hybrid→保时捷 919 Hybrid、salt spray test chamber→Micro Test Chamber），拒绝的正是原先会配错图的高危词（onboarding、aging test fixture、charging rack、中文 imageQuery）。浏览器端到端：3 词 × 3 风格共 9 张卡，7 张出图全部绘制成功、2 张技术词按设计留排版兜底，控制台零报错。`tests/learning-cards.test.mjs` 扩至 **82 项**。
- **验证（微信工具）** — `tests/test_wx_reader_clean.py` 扩至 **12 项**（发言人归属/1对1/meta 截断/昵称缓存/超长正文），`tests/wx-scheduler-mock.e2e.mjs` 扩至 **68 项**（reader/server/双副本源码闸门）；真机复验「Lyft Asia」群 112 条：账号前缀残留 0，发送人由「李寳川 / Jonny_Tang / 群名」变为「Lyft HW REL - Raymond曉笨 / Lyft GSM - Sunny / simon.yuan」，30 天大群 570 条按前缀计数逐一对齐。⚠️ 需重启 `wechat_scheduler` 服务后生效。

### v0.60.3 (2026-12-15)
- **鎏金主题字体与奶油对齐**：移除 `lf-gilt` 专属字体设置——不再覆盖 `--font-display`（原 Instrument Serif + 霞鹜文楷标题栈），标题不再改 400 字重 / -0.012em 字距，`.hero-sub` 字距与 `em` 斜体一并收回；两主题现共用同一字体栈（`--font-display` Syne→Plus Jakarta→Noto Sans SC、`--font-ui` Inter→Noto Sans SC）和同一套标题排版，切换主题只换配色与金边/纸纹质感。仅保留古金 `em` 强调色。
- **清理**：删除已无引用的 Instrument Serif 两枚 woff2（根目录 + `chrome_extension/fonts/` 各一份）与 `@font-face`；霞鹜文楷子集继续随包（英语学习页正文/学习卡共用）。
- **验证**：`tests/theme.test.mjs` 78→**81 项**（`--font-display` 全文件仅 `:root` 一处声明、§12 鎏金层零 font-family/font-weight/letter-spacing/font-style 覆盖、Instrument Serif 零残留、霞鹜文楷双副本存在）；浏览器实测奶油/鎏金两主题在 `index.html` 与 `english_learning.html` 的 body/h1/h2/按钮计算字体、字重、字距完全一致，配色照常切换（背景 #f5f1ea ↔ #0b0d10）。

### v0.60.2 (2026-12-14)
- **API 配置默认收起**：英语学习页首次进入/刷新后 `#apiConfig-content` 默认 `collapsed`（收起），点击标题或键盘 Enter/Space 才展开；同步 `aria-expanded`，不再每次占满首屏。
- **学习结果卡片化**：详细讲解区 `#resultContent` 改为响应式卡片网格（宽屏 2 列、≤960px 单列），词头/长翻译/整句单词讲解跨两列；学习卡 deck 仍保持自己的三列布局，不被网格污染。
- **验证**：`tests/learning-cards.test.mjs` 64→**67 项**（API 默认收起、结果网格、deck 清空 class）；浏览器实测配置默认高度 0、点击展开、单词结果 6 张卡两列（643px×2）。
### v0.60.1 (2026-12-14)
- **主题删减为 2 款**：按反馈删除青瓷 Celadon、松烟 Pine、曜石 Obsidian，只保留 **奶油 Cream（默认）** / **鎏金 Gilt**；旧 `lf-celadon`/`lf-pine`/`lf-obsidian` 等相关设置自动迁移（浅色→奶油、深色→鎏金），默认 `:root` 回到奶油。
- **学习卡 3 风格**：每个输入单词/句子一次生成 **3 张不同风格卡**（单词：核心/场景/拓展；句子：结构/场景/升级），内容各有侧重（释义/搭配/词族、结构/场景/升级改写），宽屏 **420px × 3 列**同屏并排，窄屏 2/1 自适应；每卡有风格标签、独立配图与朗读；一次最多 3 个输入（共 9 张）。
- **红框字体修复**：卡组标题「学习卡 / 单词卡 · N 张 · 3 种风格」改用页面同一文楷字体，不再落宋体；卡片展示字仍为 Fraunces。
- **验证**：theme 78、learning-cards 64（v0.60.2 起 67）；浏览器实测 2 主题选项、3 张卡同屏、风格标签/标题字体/420px 列宽。

### v0.60.0 (2026-12-14)
- **删除靛蓝 Iris，新增青瓷 Celadon（浅，默认）/ 松烟 Pine（深）**（v0.60.1 已按反馈删除青瓷/松烟/曜石，仅留奶油/鎏金）：当时共 5 款（浅 2：青瓷/奶油；深 3：松烟/鎏金/曜石）。青瓷 = 月白纸 `#f0f5f1` × 青瓷绿 `#2f7a68` × 铜 `#b07a58`；松烟 = 松墨绿黑 `#0c1411` × 青玉 `#8fbfa8` × 烟铜 `#c99a6d`；两套均有衬线标题、发丝边卡片、纸纹/松烟柔光与 WCAG 严格档；`:root` 默认锚点与迁移表改为 `lf-celadon`，旧 `lf-iris` 自动迁移。
- **英语学习页阅读舒适度**：页面 root 字级 16→**19px**（wrapper 15→19px），标题/正文/输入/标签整体放大；学习卡 340×444 → **460×560**（句子卡 680/720），配图 148→210px，单词展示字 / IPA / 背面释义与例句同步放大；≤520px 长单词单独降档避免溢出；卡片配图亮度 +8%。
- **验证**：`tests/theme.test.mjs` **99 项**、`tests/learning-cards.test.mjs` **61 项**全绿；浏览器实测 5 款主题选项（无 Iris）、默认青瓷、青瓷/松烟 1440 与 390 宽、卡片 460×560/336×560、页面字级 19px、刷新/迁移正常。

### v0.59.1 (2026-12-13)
- **学习卡朗读语速可调（0.5×–1.2×）**：卡组标题下新增「语速」下拉（1.2/1.0/0.9/0.8/0.7/0.6/0.5×），单词卡、句子卡、例句喇叭与自动卡组共用同一设置；修改后同步顶部朗读滑杆与所有卡组，写入 `englishCardRate` 持久化，刷新后保持。自动学习卡与「换一批」重生成的卡组也会带当前语速。
- **验证**：`tests/learning-cards.test.mjs` 57→**60 项**（语速选择器、applyCardRate、卡片朗读传参断言）；0.8×/0.6× 实测 `utterance.rate`、刷新后选择与主滑杆均保持；全套测试全绿。

### v0.59.0 (2026-12-13)
- **学习卡三件事：字体、自动生成、配图（双副本）**
  - **字体**：卡片展示从 Instrument Serif 换成随包的 **Fraunces 600**（更圆润、更有记忆点，35KB/OFL 1.1）；英语学习页的正文仍为霞鹜文楷，标题/展示统一为 Fraunces，整页只保留两套字体。
  - **自动生成**：卡片生成栏新增「查询后自动生成」开关（默认开，localStorage 记住）。点「学习单词」完成讲解后，按输入自动判断单词卡/句子卡并生成一套学习卡，显示在「学习结果」上方；可「换一批」重试，失败不影响详细讲解；开关关闭时只发一次请求。
  - **配图**：AI 为每张卡返回 `imageQuery`（2–4 个可拍摄的英文名词）；前端用 Openverse 公共 API 只搜 CC0/公共领域图片，按横图/尺寸过滤、缓存 30 天；图片异步加载，失败/离线时保留主题渐变 + 首字母/引号兜底，不出现破图。统一走 Openverse 缩略图代理（Flickr/Stocksnap 直链在部分地区会 403/被墙），并排除标题含 3D/渲染/插画/图表的结果。
  - **验证**：真实查询「decorate」与「We're up against a hard deadline…」均自动出卡；Openverse 配图在 Gilt/移动端加载完成；卡片字体计算值 `Fraunces Card`；自动开关关闭时只发 1 次请求。`tests/learning-cards.test.mjs` 49→**57 项**（Fraunces/OFL、媒体槽、自动生成、Openverse/imageQuery 断言）；全套测试全绿。

### v0.58.1 (2026-12-13)
- **英语学习页字体统一 + 学习卡发音修复（双副本）**
  - **字体**：整页收束为两种随包字体——正文/控件统一 `霞鹜文楷（Gilt WenKai SC）`，标题/英文展示统一 `Instrument Serif`；IPA 单独用 `Inter / Segoe UI` 保证音标符号完整。移除页面上的 Google Fonts 外链（国内/离线不再退化到微软雅黑与 Segoe UI 混排），文楷子集补入 ASCII/Latin/常用符号（3,960 字 / 887KB），标题字重降为 600。
  - **发音**：修复双面卡片命中层——给 `.el-fc-front/.el-fc-back` 按翻转状态分配 `pointer-events`，背面喇叭不再被正面索引盖住、点击不再误触整卡翻面；卡片朗读强制 `en-US` 并优先匹配英文系统音色（避免中文音色读英文），无英文语音包时用可用音色朗读并一次性提示安装路径；`speakSlowly` 复用同一音色选择。
  - **验证**：真实鼠标点击背面喇叭（非 `element.click()`）确认 `speak` 收到单词/整句且卡片保持背面；单词卡、句子卡、Iris 浅色/Gilt 深色、1440/390 宽均复验。`tests/learning-cards.test.mjs` 42→**49 项**（新增整页字体、命中层、无 Google Fonts、英文音色匹配、缺失语音包提示断言）；全套测试全绿。

### v0.58.0 (2026-12-13)
- **英语学习页新增「学习卡」：单词卡 / 句子卡（双副本 + 独立 learning-cards.css）** — 输入区下方新增生成栏，模式可切换；生成结果以可翻面的双面卡组呈现，不再只是长文讲解。
  - **单词卡**：正面大字 + 美式音标/词性/中文场景标签/中文短语，背面释义、两句用途不同的地道例句（目标词金色高亮）、同义替换与「地道一点」；输入按行/逗号/分号切词并去重，单词卡最多 8 张。
  - **句子卡**：正面读原句（Instrument Serif），背面自然译文、句型/时态标签、2–4 个关键意群拆解（原词必须在句中逐字出现）、语感提示与 1–2 个同义改写；按行 + 句末标点切句，缩写（Mr./e.g.）不误断，最多 8 张。
  - **交互与主题**：点击/Enter/Space 翻面，喇叭单独朗读不触发翻面，顶部已翻进度条；3/2/1 列居中卡堆，句子卡加高至 520/560；全部颜色走 `--el-*` 主题令牌，四款主题自动适配，支持减少动态与打印展开。
  - **数据链路**：AI 返回严格 JSON（`{kind:'cards',mode,cards}`），历史回放复用同一卡组；当前结果可复制 Markdown、转微信格式，历史批量导出 MD/HTML 均包含卡片内容。新增 `tests/learning-cards.test.mjs` 42 项（双副本一致 / 页面挂载 / 核心段逐字一致 / prompt 契约 / 历史导出接线）。
  - **验证**：全部测试套件全绿（learning-cards 42 / theme 88 / summary-template 288 / attachment 193 / markdown-export 59 / timeline-export 44 / rich-render 34 / pdf-parse / stream-and-url / bridge-timeout）；浏览器实测单词卡与句子卡生成、翻面、历史回放、复制、MD/HTML 导出、Iris 浅色与 Gilt 深色、1440 与 390 宽、4 卡居中布局。

### v0.57.0 (2026-12-13)
- **新增深色主题「鎏金 · Gilt」（共享 theme.css / theme.js，双副本 + 独立字体子目录）** — 以职场单词卡样张的编辑级暗色语言为基准落到应用 UI：墨黑暖底 `#0b0d10`（径向古金/钢青微光，不用纯黑）× 古金主色 `#d3ad6a` × 钢青辅色 `#8fa6a3`，奶油正文 `#f3eee5`、弱化字 `#9a9386`（dim 6.39:1 / 链接 9.48:1 / 按钮白字最浅端 3.46:1，严格 WCAG 档）。
  - **质感层（theme.css 第 12 节，仅 `lf-gilt`，`@media screen` 包裹）**：标题英文用 Instrument Serif、中文用**霞鹜文楷 Medium**（GB2312 一级字 + 全站 UI 的 3758 字子集，`fonts/` 离线自托管，OFL 1.1；生僻字逐字回落本机衬线）、字标改亮金渐变、图标砖实心古金 + 深墨图标、卡片古金发丝边 + 顶缘受光、噪点提到 0.075 并改 soft-light、选中态古金薄纱、按钮金属顶缘高光；`保存配置` 统一深铜金底，英语学习 `el-btn-success/danger` 退为薄涂细边（一次只留一个实心主操作），toast info/success 压深保证白字可读。
  - **注册与协议**：`THEME_GROUPS` 深色组新增 + `DARK_THEMES` 登记；106 项变量超集、4 款色板、`.md-timeline` 深色变量组、打印回落浅色（顺手修正时间轴打印选择器特异性）；`tests/theme.test.mjs` 扩至 88 项（4 款注册 / 变量超集 / WCAG / 字体文件与 OFL 许可 / 质感层断言）。删旧主题的迁移表不变。
  - **验证**：`tests/theme.test.mjs` 88 项 + 既有 8 套全绿（attachment 193 / summary-template 288 / markdown-export 59 / timeline-export 44 / rich-render 34 / pdf-parse / stream-and-url / bridge-timeout）；真实浏览器实测首页、工作报告（含 iframe 跟随）、任务清单、邮件总结、AI 解析、英语学习 × 1440/390 宽，主题面板四款往返切换无残留变量，并确认 840KB 中文子集字体按需加载（`document.fonts.check` + resource timing）。

### v0.56.0 (2026-12-10)
- **总结模板扩至 43 套：新增「🧰 商务模板库」18 套（工作报告 / 邮件总结 / AI 解析三页共用）** — 按需求把 `ai-template-kit` 技能的 18 套结构重新加入，与既有 scenario-templates 25 套并存：K1 一页纸高管摘要、K2 五段式日/周报、K3 工程失效分析一页纸、K4 金字塔 MECE、K5 SCQA、K6 复盘 KPT、K7 STAR、K8 7 段式纪要、K9 决策型纪要、K10 客户访谈、K11 周会/1:1、K12 1-2-3 图表页、K13 周报数据卡、K14 数据故事五幕、K15 6M 鱼骨、K16 线上事故 6 类、K17 通用导图大纲、K18 框架四件套。集中定义在 `ai-service.js`（双副本逐字一致）：`SUMMARY_TEMPLATES` 25→43 项（新 scene「🧰 商务模板库」）+ `SUMMARY_TEMPLATE_PROMPTS` 18 段正文；三页下拉分组改为从清单派生（44 项 / 6 组），旧保存选择不受影响。
  - **精美视觉套件（全模板注入）**：新增 `SUMMARY_TEMPLATE_VISUAL`（独立数据源 visual-contract.json 逐字内嵌，1204 字符），由 `summaryTemplatePrompt()` / `freeSummaryPrompt()` 统一追加——**25 场景 + 18 商务 + 三页默认总结全部生效**：SVG 封面（900×260 深色卡）、按内容配 SVG/mermaid 图（饼/条/折线/流程图/思维导图/风险矩阵）、每模块 1 个 emoji、关键数字加粗、✅⚠️❗ 徽章、待办/对比/指标一律表格、**议题独立成行且 emoji 不重复**、结构触发约定（`## N 标题` / 「指标 | 数值」两列表 / 风险列表 ❗⚠️✅ 前缀）；邮件撰写类模板保留「正文可直接发送、不套封面与配图」例外。prompt 顺序：正文 → G-SPEC → 视觉套件 → 本任务说明 → 时间轴骨架（可选）→ 通读优先 → 用户额外要求 → 输出语言。
- **富文本视觉加工管线（共享 markdown.js，预览与全部导出一次生效）** — 把 voice_transcription 已验收的美观要求落到渲染层：① 含 h2 的总结自动模块卡片化（`.mdr-hero` 封面卡 + 每 h2 一张 `.mdr-sec` 卡，渐变 + 细网格纹理）；② `## 2 标题` 自动编号章（两位补零圆角 chip）；③ 「指标 | 数值」表自动升级 KPI 数字卡（四色轮换）；④ 议题彩色标签三形态（h3 编号议题 / 加粗独立段+列表 / 列表项加粗头+嵌套列表），同卡 ≥2 个才启用、六色轮换、逐议题换色；⑤ 待办与风险彩色徽章——负责人同名同色、截止琥珀/逾期红、优先级红/琥珀/绿、风险列表行首 ❗⚠️✅ 按 emoji 定色。所有颜色走主题令牌 + 浅色兜底（`var(--token,#hex)`），靛蓝/奶油/曜石三主题自动适配；无 h2 的普通 Markdown、代码块、公众号纯文本转换零影响。
  - **时间轴识别增强（同文件）**：行首支持 `[00:23]`、全角冒号 `00：23`、`h:mm:ss`、**片段N / 阶段N / 环节N / 期N**；支持纪要双栏行「片段1｜Ben｜**复现背景** ‖ 要点」→ 时间 + 👤发言人 + 加粗标题 + 要点；彩点 emoji 直接决定圆环颜色（🔵 蓝 / 🟤 琥珀 / 🔴 红 / 🟢 绿）；条目上限 40 → 60；修「3.5 版本发布」被误判日期的缺陷。
  - **导出**：HTML 导出把同一份组件 CSS 注入文档一次（模块卡仍为可折叠 details），徽章/KPI/议题标签/时间轴原样呈现；MD 导出不变。
  - **验证**：新增 `tests/rich-render.test.mjs` 34 项全绿；`tests/summary-template.test.mjs` 扩至 288 项（43 套 / 六组 / 视觉套件仅一次 / prompt 顺序 / 双副本）；既有 8 套全绿（markdown-export 59 / timeline-export 44 / attachment 193 / theme 71 / pdf-parse / stream-and-url / bridge-timeout）；浏览器实测三页下拉 44 项 6 组、K1 真实请求 system 携带 K1 正文+G-SPEC+视觉套件、K1 结果卡片+KPI 渲染、lf-iris 浅色与 lf-obsidian 深色截图、导出 HTML 截图。

### v0.55.1 (2026-11-30)

- **修复：插件改模型后重开页面不一致（邮件总结 / 工作报告 / 英语学习，双副本）** — 三页启动时优先读本页私有配置（`email_summary_config` / `wr_work_config` / `apiConfig`），插件的新模型只能靠 content script 启动推送覆盖；推送发生在页面注册监听器之前即丢失，重开后停留在旧模型。首页 v0.25.11 已用「启动握手」修复同类竞态，其余页面缺同一机制。
  - 邮件总结 / 工作报告 / 英语学习：监听器就绪后补发 `request-config` 启动握手（主动向扩展请求一次配置，插件配置为全局权威；无扩展环境无人应答，零副作用）。
  - `ai-service.js` `initConfigSync` 末尾统一补同一握手：AI 解析 / AI 提示词 / 微信工具的同类竞态一并加固。
  - 工作报告扩展页：`init()` 补「插件 config 为连接信息权威源」启动读取（`work_config` 仅保留语言/模板等本页偏好）——扩展页无 content script 注入，握手不可达，此前扩展内打开必现旧模型。
  - 附带修复 `english_learning.js` v0.41.0 `initConfigSync` 调用漏写 `()` 从未执行的缺陷（统一配置通道与启动握手真正生效）。
  - 验证：新增 `tests/config-sync.e2e.mjs`（真实 Chromium + 真实扩展 46 项：http 与 file:// 冷启动 × 7 模块、扩展内 7 页冷启动、实时同步、无扩展回退；页面脚本延迟注入确定性复现推送丢失；测试隔离不触碰本机同步服务）改前复现三页失败、改后全绿 + 既有 7 套测试全绿。

### v0.55.0 (2026-11-27)
- **主题精简：12 → 3 款（共享 theme.css/theme.js，双副本）**：移除 9 款旧主题——青屿 Verdant / 纸感白 Paper / 雾霭 Mist / 晴空 Sky / 石墨 Graphite / 板岩 Slate / 午夜 Midnight / 轨道 Orbit / 夜曲 Nocturne，仅保留 **靛蓝 Iris `lf-iris`（浅色，新默认）** / **奶油 Cream `lf-cream`（浅色）** / **曜石 Obsidian `lf-obsidian`（深色）**。
  - 默认主题改为靛蓝 Iris：`:root` 兜底锚点由 verdant 移交 iris（JS 加载前的浅色回退与默认主题一致）。
  - 删除 9 个变量块/色板/注册项与第 12 节「青屿专属组件层」整层（含词头卡覆盖）；`.md-timeline` 深色选择器组收敛为 obsidian 单款；theme.css 2469 → 1315 行、theme.js → 250 行。
  - **兜底迁移**：9 个被删 id 全部登记进 `getSavedTheme()` 迁移 map（verdant/sky→iris，paper/mist→cream，graphite/slate/midnight/orbit/nocturne→obsidian）；旧 `cat-*` 12 项与 v0.47.2 已删 6 款的迁移目标同步重指向现存 id；未知 id 回落 lf-iris。老用户本地残留设置自动落到最近主题并写回存储，深色选择不会静默变浅色。
  - **测试重写为 71 项**（tests/theme.test.mjs）：双副本逐字一致 / 3 款注册 + 9 id 零残留 / set 行为 / 兜底迁移（含旧 cat-* 与未知 id）/ `:root` 锚定 + 变量超集 / WCAG 分级（iris·obsidian 严格档、cream 旧款底线）/ §8c·8c.2 控件精修层。全套 8 套 + wx e2e 全绿。
  - 浏览器实测：面板仅 3 选项（浅 2/深 1 分组）、默认 iris、残留 `lf-graphite`→obsidian（data-mode=dark 保留）、`lf-verdant`→iris、cream/obsidian 切换计算色与截图目视无异常。

### v0.54.0 (2026-11-27)
- **全站控件质感精修 + 两款新主题（共享 theme.css/theme.js，双副本）**：
  - **控件精修层（§8c/8c.2）**：统一控件高度令牌（`--ctl-h:34px`/`--ctl-h-lg:42px`，min-height 只抬不压，不动页面 padding/响应式）；次级按钮（btn-tool/btn-sm/btn-copy/btn-preview/btn-danger）字重 600 + 圆角 `--radius-md` + 悬停抬升 -2px；主 CTA（translate-btn/btn-summarize）字重 650 + 字距 0.02em 拉开层级；tab-nav 统一最小高度；焦点环改 `var(--primary)`（WCAG 2.4.7）；Toast success/info 令牌化（`--green-rgb`/`--primary-rgb` 带回退）；主 CTA 内 kbd 提示统一白字（修复深色字压渐变底对比不足）。页内 `<style>` 后加载会盖共享层 → 用 `button.xxx` 元素限定选择器抬高特异性温和压过。
  - **新增 2 款主题（10→12，浅 6 + 深 6）**：浅色「靛蓝 Iris」`lf-iris`（净白 `#f6f6fa` × 靛蓝 `#6366f1`，与导出壳靛蓝同源）、深色「曜石 Obsidian」`lf-obsidian`（`#121218` × `#8b93f8` + 琥珀 `#f5a623`）。注册三处×2 副本齐全（变量块/色板/THEME_GROUPS+DARK_THEMES）；新块按 **106 项变量超集协议**写全（旧 10 块 85 项交集 + 17 项补齐：green/red/white alpha 族、md-pre/table/th、scanline/grid/star-opacity 等）。
  - **新增 `tests/theme.test.mjs`（38 项）**：12 款注册一致性（js↔css↔色板↔DARK_THEMES）/ 变量超集 / WCAG 对比度分级（iris/obsidian/verdant 严格档 4.5:1、3:1；旧款底线 dim≥2.5、btn≥1.5，27 处历史缺口记为已知遗留）/ 控件精修层断言 / 双副本逐字一致。
  - 验证：8 套测试全绿（theme 38 + summary-template 172 + attachment 193 + markdown-export 59 + timeline-export 44 + bridge-timeout/stream-and-url/pdf-parse）；浏览器实测工作报告/首页 × Iris/Obsidian（12 选项面板、切换落地、控件计算样式、截图目视无错位）。

### v0.53.0 (2026-11-27)
- **AI 总结输出对齐 voice_transcription（工作报告/邮件总结/AI 解析三页，双副本）**：
  - **默认提示词统一 G-SPEC 契约**：三页旧默认格式（工作报告 📋工作总结/🔑要点总结、邮件四段式+To Do List、AI 解析 SKILL 铁律）由 `freeSummaryPrompt` 取代，与参考项目自由总结完全一致（通读优先 + 【输出契约】①-⑦ + 【用户额外要求】）；邮件线程结构由 G-SPEC 时间轴条款与 E1-E5 模板覆盖，旧 EMAIL_THREAD_PROMPT/SKILL_PROMPT/DOC_SUMMARY_PROMPT 物理删除。
  - **输出语言收敛 17 项**：跟随原文（auto）+ 16 种常用语言，三页统一由 `AiService.OUTPUT_LANGS` 渲染（替换 30 项静态选项）；语言指令置 system 最末并附 ①-⑦ 对照清单，防切换语言时契约衰减；非法语言值回退 auto。工作报告输入语言 UI 隐藏（元素保留，兼容旧配置与历史记录）。
  - **超长文 map-reduce**：>12000 字符触发分块通读（8000 字符/块、并发 2、上限 120 块），替代邮件页旧 60000 字符首尾截断；进度显示「理解全文 x/y」；终稿以要点合集为材料，temperature 0.3。
  - **取消快路径**：abort 后立即抛 AbortError（不再等桥接探测 1.5s），邮件页「取消生成」即时落定；`chat` 支持页面级 config 与 signal 透传。
  - **导出产物对齐（同批）**：① HTML 内容宽度 1180→**1280px**（参考 exporters.ts，与 App max-w-7xl 同步），打印收回 760px（A4@96dpi）；② 视觉全面换参考规格：白底/行高 1.75/主色 teal→靛蓝 #6366f1 系（h1 下划线、h2 左竖条、表头浅靛深字、深色代码块、浅靛引用块；mermaid 主题变量 + cScale/pie 色板全靛蓝化），**模块卡片功能保留**（折叠/逐模块复制/工具栏）；③ 下载文件名取**总结标题**：`AiService.summaryFileTitle`（首个 # 标题，去非法字符、30 字上限、回退「AI总结」）+ `timestampName`（名-YYYYMMDD-HHMMSS.ext），三页 HTML/MD 导出共用，HTML 页面标题同步；历史批量导出保留旧命名。
  - wechat_schedule 语言下拉与 langName 排除 auto。
  - 验证：tests/summary-template.test.mjs 172 项全绿（17 语言表/map-reduce/取消快路径/双副本锁定）+ markdown-export **59 项**（版式/打印/命名/色板锁定）+ attachment 193 / timeline-export 44 + bridge-timeout / stream-and-url / pdf-parse 全绿；浏览器 fetch 桩实测三页（17 项下拉/en 偏好恢复/G-SPEC+语言尾注/模板分支/20829 字符→3 map+1 final/取消 <0.8s）+ 扩展副本三页冒烟 + 导出实测（三页文件名取总结标题、1440 视口实宽 1280、计算样式与 mermaid 真实渲染全靛蓝、截图目视）。

### v0.52.3 (2026-11-27)
- **时间轴导出对齐 voice_transcription：确定性识别 + 行内样式卡片（预览 / HTML 导出 / MD 导出三处一致）** — 用户要求：导出文件的时间轴参考 F:\gitee\voice_transcription 项目。移植该项目 `src/lib/ai/timeline.ts` 的识别与渲染逻辑进共享 `markdown.js`（双副本逐字一致），不再只依赖模型输出 HTML 骨架：
  - **两类自动识别**：① 表格——表头含时间列（时间/日期/时间戳/时间点/when/date，或首列全为 mm:ss）+ 事件/任务列，≥2 行；含状态列 → 任务轴，否则事件轴；② 列表——G-SPEC「彩点 emoji + 日期」条目（🟢 2026-11-20 …），≥2 条、≥60% 命中、≥50% 带时间戳；✅❌🚧📦 状态列表 → 任务轴。仅平铺列表尝试升级，嵌套列表与任务 checkbox 不动。
  - **渲染（1:1 复刻样张 + 深浅主题自适应）**：行内样式一律 `var(--tl-*, 浅色兜底)`——**浅色主题 / 单文件 HTML 导出（浅色壳）/ md 查看器**吃兜底值（白面板 #ffffff、深色文字、高对比四色 #16a34a/#0284c7/#dc2626/#b45309）；**5 款深色主题**（石墨/板岩/午夜/轨道/夜曲）由 `theme.css` 追加的 `.md-timeline` 变量块覆盖为样张同款深色（面板 #0c1220、正文 #c9d4e0、要点白色、四色 #3cb371/#4aa3d8/#e05c66/#d9a520）；`@media print` 一律回落浅色（与浅色面栈基线一致）。版式：空心彩色圆环节点（2.5px 描边，环心压细竖线）+ 同色加粗时间戳与标题同行 + 正文行内强调保留（`**要点**` 加粗、`*斜体*`、`` `代码` `` chip）+ 面板顶部四色图例行；任务轴保留完成划线 + 状态 chip（✅/🚧/❌/⏳/📦）。
  - **三处一致**：预览 `renderMarkdown` 表格/列表分支命中 → 卡片；单文件 HTML 导出 `mdToHtml` 走同一渲染器；MD 导出在 `AiService.downloadText` 闸门 + 4 处页面本地直连下载点（workreport/email_summary/wechat_schedule/english_learning，双副本）按 mime `text/markdown` 统一升级（新增第 4 个全局导出 `upgradeMarkdownTimeline`）——幂等、跳过代码围栏与既有 tl-* 骨架（模型骨架路线保留兼容），普通表格/列表一字不动；公众号纯文本 `markdownToWechat` 不受影响。
  - **缺陷修复**：astral emoji 字符类 `/[✅❌🚧📦]/` 无 `/u` 标志时按代理对半匹配——🟢🔵🟡 与 🚧📦 共享高代理 D83D 被误判任务类，彩点列表误渲染成任务轴；加 `/u` 并回归断言锁定。
  - **验证**：新增 `tests/timeline-export.test.mjs` 44 项全绿（识别/渲染/升级幂等/围栏与骨架保护/downloadText 与页面本地下载点接线/双副本一致）+ markdown-export 45 / attachment 175 / summary-template 106 / bridge-timeout / stream-and-url / pdf-parse 全绿；浏览器 fetch 桩实测：工作报告生成 4 类时间轴内容 → 预览 3 卡片（事件表/任务表/彩点列表各归其位），导出 MD/HTML 均含卡片且普通内容保留，lf-verdant 浅色与 lf-graphite 深色主题截图验证（第三轮改为主题自适应：computed style 实测 graphite 面板 rgb(12,18,32)/白要点、verdant 面板 rgb(255,255,255)/深色要点）。

### v0.52.2 (2026-11-27)
- **通读优先：AI 必须先完全理解全部输入与附件，再按用户要求总结（工作报告 / 邮件总结 / AI 解析三页，双副本）** — 用户要求：AI 必须在完全理解所有的输入以及附件的内容之后，再根据用户的要求进行总结。
  - `ai-service.js` 新增共享规则 `READ_FIRST_RULE` / `READ_FIRST_RULE_EN`：逐份完整通读全部输入与所有附件（多附件以「===== 附件 N：文件名 =====」分界），禁止只凭标题、开头或局部片段下结论；完全理解后再按【解析要求】与模板结构总结；内容若被截断须明确声明、禁止臆造省略部分。
  - **全路径注入**：全部总结模板（`summaryTemplatePrompt`，v0.56.0 起 43 套）、AI 解析默认/邮件线程提示词（`analyzePrompt` / `emailPrompt`，中英文分支）统一追加；工作报告默认中/英提示词引用追加；邮件总结页文档提示词开头强化、邮件线程提示词新增铁律 7「通读优先」。用户消息结构不变（【解析要求】仍在最前），顺序约束由系统级规则保证。
  - **验证**：`tests/attachment.test.mjs` 扩至 **175 项全绿**（规则导出/25 模板注入/邮件双分支/双副本段逐字一致/两页接线）；既有套全绿（summary-template 106 / markdown-export 45 / 其余）；浏览器实测以 fetch 桩拦截真实请求体，覆盖三页 9 场景（默认/模板/邮件/中英文），系统提示词均含通读优先规则。

### v0.52.1 (2026-11-27)
- **「解析要求」输入框升级为可全局查看编辑的大文本域（邮件总结 / 工作报告，双副本）** — 用户反馈：总结要求/解析要求内容多时单行输入框只能横向滚动，无法全局查看修改。
  - **单行 input → 自动增高 textarea**：随内容自动长高（44px 起，上限 220px 后内部滚动），短要求保持工具栏单行紧凑，长要求直接多行可见；`white-space: pre-wrap` 支持多行粘贴。
  - **⤢ 大编辑器弹窗**：字段右侧新增展开按钮，打开宽 860px（随视口收缩）的「完整编辑」弹窗——大文本域（≥280px 高、随视口自适应）可整体查看/修改全部要求；**保存写回原字段并复用既有 change 持久化**（`work_config.summaryInstruction` / `email_summary_config.instruction`），Ctrl+Enter 保存、Esc/取消/点击遮罩不保存；⤢ 按钮 `mousedown preventDefault` 防中文输入法合成态丢字（§5.2 坑）。
  - **实现坑**：弹窗文本域选择器须 `.instr-modal-overlay .instr-modal textarea` 提升特异性——theme.css 触屏媒体查询 `html[data-theme="lf-verdant"] textarea { min-height:44px }` 会压过单类选择器，且全局 textarea 带内凹阴影；高度用 `min(280px, 40vh)` 防小视口溢出。
  - **验证**：`tests/attachment.test.mjs` 扩至 **164 项全绿**（新增 textarea 化/弹窗结构/写回复用 change/升级段双副本与跨页逐字一致断言）；既有套全绿（summary-template 106 / markdown-export 45 / 其余）；浏览器实测两页：自动增高与封顶、弹窗保存/Esc/取消/Ctrl+Enter、刷新恢复、窄视口自适应、浅深主题配色、扩展副本冒烟。

### v0.52.0 (2026-11-23)
- **附件支持 Office 文档（docx / xlsx / pptx）+ 三页新增「解析要求」输入框（工作报告 / 邮件总结 / AI 解析）** — 附件矩阵补齐为 **pdf / html / md / docx / xlsx / pptx**（另支持 .txt/.eml/.log/.csv/.json/.xlsm 等文本类），三页统一「AI 先通读全部内容 → 按解析要求 + 所选模板总结」。
  - **Office 文本提取**（`ai-service.js` 共享，双副本逐字一致）：OOXML 本质是 ZIP 容器——打包 **JSZip 3.10.1**（`jszip.min.js` 约 97KB，根目录 + 扩展目录，与 pdf.min.js 同模式，`getJsZipLib` 扩展 getURL → 同目录 → CDN 兜底）；新增 `extractOfficeText(file)` 统一入口：docx 取 `word/document.xml`（段落换行、表格单元格制表符分隔、剔除域代码）、xlsx 取 `xl/worksheets/*.xml` + sharedStrings（每表「## 表名」、行内单元格「 | 」连接、含表名还原）、pptx 取 `ppt/slides/slideN.xml`（按页「## 幻灯片 N」、段落分行）；提取结果统一按 12 万字符预算截取首尾；旧二进制格式（.doc/.xls/.ppt）明确报错并提示另存为新格式。XML→文本转换（`docxXmlToText` / `xlsxXmlToText` / `pptxXmlToText`）为纯函数，可直接单测。
  - **三页附件处理接入 Office 分支**：工作报告 / 邮件总结 / AI 解析的文件选择与解析循环识别 .docx/.xlsx/.xlsm/.pptx，走共享提取（此前 .docx 会被当纯文本读出 ZIP 二进制乱码）；accept 列表三页同步扩展。
  - **「解析要求」输入框**：工作报告（AI 要点总结标题栏）与邮件总结（输入工具栏）新增 `summaryInstruction` 输入框（AI 解析页原有解析要求不变）；填写后随内容一起发给 AI——用户消息以「【解析要求】」段开头（与 AI 解析页 analyzeContent 同一组装模式），系统提示仍为所选模板/默认规范，**模板结构与自定义要求并行生效**；留空则按模板默认结构输出。选择持久化（工作报告 `work_config.summaryInstruction`、邮件总结 `email_summary_config.instruction`，插件配置同步时保留本页选择）。
  - **工作报告无记录兜底**：筛选范围内无工作记录且输入区有内容（含载入的附件）时，AI 总结直接以编辑器内容为来源（此前直接报错），日期标注当天；提示文案相应更新。
  - **内容形态自适应（实测反馈修复）**：邮件总结默认系统提示原为「邮件线程四段式」规范（铁律要求拿不到邮件正文即拒绝），附件是 PPT/Word 等纯文档时会得到「缺少邮件正文（PDF），无法生成邮件线程总结」的婉拒输出——现按内容形态分派：`.eml` 附件或文本具备邮件特征（From/Subject 等）→ 原邮件规范不变；纯文档 → 新增 `DOC_SUMMARY_PROMPT`（结论先行 + 按材料主题组织模块 + 只列有依据的待办，禁止臆造），用户消息同步标注「文档内容（来源附件：…）」；显式选模板时模板提示词仍优先。浏览器拦截请求实测三种场景组装正确。
  - **文件形式的邮件内容（各种导出格式均可识别）**：邮件以文件形式作为附件导入时按其形态自动识别——`.eml`（归一化去 MIME 噪音）、**`.html/.htm` 邮件导出**（新增共享 `htmlToPlainText` 载入时转可读文本：去 script/style/head、块级标签转分隔、表格单元格制表符、实体解码——头部 From/Subject 随之可被邮件特征识别 → 正确走邮件线程规范；普通 .html 文档同样受益为干净正文输入）、PDF / docx / txt 导出（pdf.js / OOXML 提取后头部保留 → 邮件特征识别）；`.msg`（Outlook 二进制）明确报错并指引另存为 .eml/.html。实现坑：剩余 HTML 标签须以空串剥除（剥成空格会让制表符旁的空格被压缩规则吃掉，表格分隔失效）。
  - **验证**：`tests/attachment.test.mjs` 扩至 145 项断言全绿（新增 Office XML 纯函数提取/实体解码/共享字符串还原/幻灯片排序/旧格式报错/JSZip 双副本一致/三页 accept 与解析要求接线/内容形态自适应/HTML 转文本与 .msg 拒绝）；手工构造 OOXML 与 HTML 邮件导出样例 + 真实浏览器全链路实测（详见 §3.25）；既有测试套全绿。

### v0.51.1 (2026-11-23)
- **附件统一处理：150MB 上限 + 三页多文件附件/清空输入补齐（工作报告 / 邮件总结 / AI 解析）** — 三页共用一套附件规则：**任何附件 >150MB 拒绝并提示拆分**；PDF 走 pdf.js 本地提取（页数 500 / 文本预算 12 万字符自动提前终止）；文本类附件 ≤10MB 全文载入、10MB～150MB 自动截取首尾载入（发送给 AI 前仍按各页截断规则再截）。
  - **多文件附件（三页）**：工作报告与邮件总结的文件选择支持 `multiple` 多选（AI 解析原有），逐个校验/解析，超限或无法提取的文件跳过并提示、不中断同批其余文件。
  - **附件清单模式（交互调整，对齐 voice transcription 项目 AI 总结页样式）**：三页的附件内容**不再灌入输入框**，改为输入区下方**纵向卡片清单**——每行 = 文件名（主行）+「大小 · 状态」次行（`formatBytes` 格式化；解析中实时更新，PDF 逐页进度/读取百分比写入状态行）+ 完成绿勾 / 红色错误行 + 独立移除按钮；**提取失败的附件也留在清单中标红**（错误原因内联展示，不参与总结，汇总 toast「N 个附件提取失败，详见清单」）；内容留在内存随总结请求发送——发送时自动加「`===== 附件 N：文件名 =====`」分界供 AI 区分来源；输入框只保留用户手输文本（可与附件并存，一并总结）；「清空输入」连清单一起清；附件清单为会话态（刷新后需重新选择），草稿仅保存输入框文本。旧版二进制格式（.doc/.xls/.ppt）在文本读取层明确报错（此前会读出乱码并标「完成」）。
  - **共享助手**（`ai-service.js`，双副本逐字一致）：新增导出 `checkAttachment`（150MB 校验）/ `extractPdfText`（自 email_summary.js 上移共享，进度回调化）/ `truncateLargeText`（保留首 60% + 尾 40%，中间标注省略）/ `readAttachmentText` / `readAttachmentBuffer`（带读取进度回调）/ `MAX_ATTACHMENT_BYTES`。
  - **工作报告（新增附件支持 + 清空输入）**：输入区新增「选择附件」按钮 + 文件名标签（✕ 一键清除附件）+「清空输入」按键（清编辑器 + 草稿 + 附件），附件内容读入编辑器并入草稿；页内补引 pdf.min.js。
  - **邮件总结**：旧「PDF 200MB / 文本 10MB 超限即拒」规则改为统一 150MB 上限 + 大文本截断（大文件不再直接不可用）；PDF 提取改调共享助手；文件名同步进总结元信息与历史记录。
  - **AI 解析（修复）**：修复附件选择器含 `.pdf` 但按纯文本直读产生二进制乱码的问题——PDF 现走 pdf.js 正确提取；补 150MB 校验（超限文件跳过，不影响同批其余文件）；页内补引 pdf.min.js。
  - **验证**：新增 `tests/attachment.test.mjs` 74 项断言全绿（助手行为与 150MB 边界 / 大文本截断首尾保真 / 三页接线含多文件 / 双副本逐字一致）+ 既有测试套全绿；浏览器实测三页多文件附件载入与清空。

### v0.51.0 (2026-11-17)
- **总结模板切换为 scenario-templates 25 套（工作报告 / 邮件总结 / AI 解析三页共用）** — 移除 v0.49.0 引入的 8 套 ai-template-kit 模板（exec/weekly/kpt/star/minutes/chart/fishbone/mindmap，旧选择自动回落默认），改为内嵌用户本机 **scenario-templates 技能**（`C:\Users\Administrator\.agents\skills\scenario-templates\`）的 25 套可粘贴提示词：**会议纪要（M1-M5）/ 日报周报（D1-D5）/ 任务提取（T1-T5）/ 邮件总结（E1-E5）/ 邮件撰写（W1-W5）** 各 5 套，下拉按场景 `optgroup` 分组；每套提示词 = 技能原文专属正文 + 共享【输出契约】G-SPEC（构建时统一拼接，与技能生成的内容/格式一致：结论式标题 → 30 秒 TL;DR → 正文模块 → 全局待办表，模块末尾【重点】【结论】【待办】三行）。
  - **三页接入**：工作报告（`default`=默认要点总结不变）、AI 解析（`auto`=默认自动/邮件 playbook 不变）沿用既有下拉与持久化；**邮件总结页新增「总结模板」下拉**（`default`=原邮件线程四段式 + To Do List 规范不变，选择持久化到 `email_summary_config.template`，插件配置同步时保留本页模板选择）。
  - **实现**：`SUMMARY_TEMPLATES` 25 项 `{id,label,hint,scene}` + `SUMMARY_TEMPLATE_PROMPTS` 25 段正文 + 共享 `SUMMARY_TEMPLATE_GSPEC`，集中在 `ai-service.js`（根目录与 `chrome_extension/` 两副本逐字一致）；`summaryTemplatePrompt` 统一追加输出契约、{{占位符}}材料说明（材料未提及写【待确认】）与中/英输出语言规则；未知/旧模板 id 回落默认 prompt。
  - **导出与预览修复（同版）**：模板按 G-SPEC 输出的内联 SVG 封面/表格此前在预览与导出中损坏——`markdown.js` 的 `renderMarkdown` 对 `<svg>…</svg>` 块（含 ` ```svg `/` ```xml ` 围栏展开）净化后放行渲染（剔除 `<script>`、on* 事件属性、javascript: 链接，其余仍转义）；`ai-service.js` 的 `mdToHtml` 重构为**与技能生成的交互式纪要同款版式**（用户提供的 agent 生成样张）：teal 主色 + 浅底深字白卡片，正文按顶级标题自动切成可折叠 `<details>` 模块卡（首模块默认展开，按标题关键词配图标），每模块带「复制本模块」（内嵌 markdown 源），工具栏「全部展开 / 全部折叠 / 打印·导出 PDF」（打印前自动全展开），表格 teal 表头 + 斑马纹 + 横滚容器，内联 SVG 入图框自适应，` ```mermaid ` 显示为源码块，`@media print` 打印样式→可打印 PDF；工作报告/邮件总结页废弃各自的简易转换器统一改走该函数（AI 解析与各页历史勾选导出本就走它，自动受益）。MD 导出保持技能原样（SVG 为源码形态，本地编辑器可渲染；图形完整呈现请用 HTML 导出）。
  - **时间轴按技能规范渲染（同版）**：技能调用方式第 3 步「涉及时间轴时加读 references/timeline.md」此前缺失——模型拿不到骨架只能输出普通表格或临时 HTML，且渲染端除 SVG 外全转义。修复两头：① 8 套含时间轴输出模块的模板（M1/M2/M3/M4/D2/D4/T3/E2）提示词追加 `TIMELINE_SPEC`（timeline.md 语义规则 + 事件轴/任务轴两套可复制骨架，样式 A 浅色正序 / 样式 B 深色倒序，逾期才标红）；② `markdown.js` 对 `<style>`/`<div>` 块（含 ` ```html ` 围栏内的骨架）净化放行——剔 `<script>`/on* 事件属性/javascript: 链接，`<style>` 选择器加 `.md-embed` 前缀作用域化防样式泄漏，独立 HTML 注释静默跳过——预览与导出均按技能定义的彩点竖线/胶囊/深色任务卡效果渲染。（v0.52.3 起升级为确定性识别 + 行内卡片，模型骨架路线保留兼容，见 v0.52.3 条目）
  - **Mermaid 图离线渲染 + 导出美化（同版）**：模板按 G-SPEC 输出的 ` ```mermaid ` 思维导图/流程图此前只显示源码——打包 **mermaid 10.9.1**（`mermaid.min.js`，根目录与 `chrome_extension/` 各一份，与 pdf.min.js 同模式）到应用；导出走新增 `mdToHtmlAsync`（三页结果区与历史勾选导出全部改用）：正文含 mermaid 块时**内嵌整库渲染成图**（`<pre class="mermaid">` + base 主题 teal 配色，单文件·无 CDN 不变，约 +3.3MB），`<details class="mmd-src">` 折叠保留源码兜底，库不可用（file:// 直开等）回退源码块；应用内预览同步增强（`enhanceMermaid`，CSP 安全的 `<script src>` 加载）。**宽图防挤压**：各图型 `useMaxWidth:false` 按自然尺寸渲染（用户反馈 timeline 时间图被 max-width 缩放后文字全部重叠），`.mmd` 图卡 `width:max-content` + `overflow-x:auto` 横滚查看、窄图自动居中，预览与导出一致；⚠️ 实现坑：`doc.replace('</body>', init)` 字符串替换会被库里 `$'`/`$&` 序列破坏文档（截断+DOM 重组），必须用**函数替换**。导出壳同步美化：标题卡顶部 teal 渐变色条 + 日期/来源胶囊、模块图标底色芯片、卡片 hover/展开态描边、mermaid 图卡（`.mmd`）与打印隐藏源码。
  - **验证**：`tests/summary-template.test.mjs` 重写为 89 项断言全绿（25 套清单/五组各 5 套/旧 id 已移除/每套正文关键词/契约仅拼接一次/中英语言规则/模板优先于 playbook/双副本一致）+ 新增 `tests/markdown-export.test.mjs` 22 项全绿（SVG 放行/净化/转义不回归/表格任务列表引用/mdToHtml 壳/双副本一致）+ 既有测试套全绿；浏览器实测三页（下拉分组渲染、选 W3 持久化、旧 id `exec` 回落 default）、预览 SVG 封面渲染为真实图形、导出 HTML 打开即技能规范效果（截图验证）；内嵌提示词与技能 `references/scenario-skills.md` 逐字比对一致。

### v0.50.1 (2026-11-17)
- **同步回滚三缺陷修复（任务清单「回退」根因）+ 页面闲置灰屏自愈** — 修复「上午创建的任务晚上消失、页面显示更早内容」的数据回退问题与「页面闲置一段时间后整页发灰、无 GUI」的显示问题。
  - **content.js 启动拉取键名映射修复**：启动同步自 v0.25.3 起误用网页键名（`td_todo_items` 等）直读 `chrome.storage`，而那里的记录存的是扩展本名（`todo_items` 等）——8 个映射键的「扩展为权威源」启动拉取从未生效，各页面源只能读到本源旧 localStorage。现按 `RECORD_SYNC_KEYS` 做 CS→LS 映射，页面打开即与扩展权威数据对齐（这是跨端不一致与恢复后旧值反复复活的根因）。
  - **恢复写回补键名归一化**（`data-sync.js` `applyState`）：备份键多为网页 localStorage 名，现逆映射回扩展本名写入 `chrome.storage`（与 background `applyRestoredState` 同一规则、同名保留扩展侧），恢复后扩展各模块也能读到数据。
  - **恢复确认框明示新旧**（`cloud-sync.js`）：恢复前显示「备份时间 vs 本机最后备份时间」，备份比本机旧时显式 ⚠ 警告——多机同仓时「云端较新」只代表备份时间新，内容未必新。
  - **页面闲置自愈**：① 标签页被 Chrome 内存节省程序丢弃后重画失败整页灰掉 → 检测 `document.wasDiscarded` 回到前台自动刷新；② 休眠/锁屏后 GPU 进程重启合成失效发灰 → 回到前台强制重排触发重画；③ 扩展被重载/更新后旧页面上下文失效 → 扩展页与侧边栏（含全部子页 iframe）回到前台自动重载新版本。弹层/设置面板开着时不自动刷新，防丢未保存草稿。覆盖全部工具页（扩展 + 网页版）与侧边栏。
  - **验证**：node --check 全部通过；事故现场经备份仓库 git 历史（8000+ 快照提交）逐时核对定位；另提供按时间点抢救任务清单的恢复文件（仅替换任务清单键，其余数据原样）。

### v0.50.0 (2026-11-17)
- **重装扩展自动恢复页面记录（移除 → 重新加载无感找回）** — Chrome 移除扩展时会清空 `chrome.storage.local`（全部页面记录所在），本版在重新加载扩展后自动从本机 `wechat_scheduler` 备份服务拉回最近数据，页面记录无感恢复。
  - **安装时自动恢复**（`background.js`）：`onInstalled` 检测到全新安装且本地存储为空 → 拉取 `GET /api/browser-data`（推送态为空时兜底读 `latest.json` 快照）→ 写回 `chrome.storage.local`；服务不可达时静默跳过（不打扰、不弹错）。
  - **页面打开兜底**（`data-sync.js`）：安装时服务恰好未启动的场景，之后打开任一模块页检测到本地为空，自动补一次恢复并刷新页面（sessionStorage 守卫防循环）。
  - **键名归一化**：服务端备份是「最后推送者胜」，可能来自网页版推送（键为 `wr_work_records`/`translate_history`/`translate_config` 等页面 localStorage 名）——恢复时按 `RECORD_SYNC_KEYS` 逆映射 + `translate_config→config` 翻译回扩展本名（两侧同名时保留扩展侧，权威源），否则扩展模块读不到数据。
  - **配套**：恢复成功后模块页顶部轻提示「☁ 已从本地备份恢复 N 项数据」（3 秒淡出）；新增 `chrome.storage.onChanged` 监听 → 保存记录后 4 秒内即推送备份（消除原 60 秒心跳窗口）；仅点「重新加载」不移除时（存储还在）绝不覆盖。无新增权限。
  - **验证**：语法检查 + 既有 27 项单测全绿；用服务上真实备份数据仿真恢复归一化（工作报告记录 5 条 / AI 总结 4 条 / 翻译历史 5 条等正确还原为扩展键名）。

### v0.49.0 (2026-11-14)
- **总结模板体系（工作报告 + AI 解析，网页版与扩展双端同步）** — 模板结构取自 `ai-template-kit` 模板工具箱（专业总结 / 会议纪要 / 图表总结 / 鱼骨图 / 思维导图五大类），新增 8 套可选总结模板：**一页纸高管摘要 / 五段式周报 / 复盘 KPT / STAR 成果 / 会议纪要（7 段式）/ 图表数据总结 / 鱼骨图根因分析（6M）/ 思维导图大纲**。
  - **工作报告**：「AI 要点总结」区新增「总结模板」下拉——**默认要点总结保留为第一项、行为不变**；选中模板后按该结构生成（结论先行标题、只用材料里的数字缺失写【待补】、一条待办一个负责人等硬规则内置进提示词）；选择持久化到 `work_config`，总结历史条目追加模板标签。
  - **AI 解析**：分析模式新增「总结模板」下拉（**任务抽取模式下隐藏**，与模板无关）；「默认（自动）」= 原行为（无模板时按解析要求生成、邮件附件自动走邮件线程 playbook），**显式选模板时优先于邮件 playbook**；选择持久化到 `ai_parse_state`，历史记录追加模板标签。
  - **实现**：模板清单与提示词集中在 `ai-service.js`（`SUMMARY_TEMPLATES` / `getSummaryTemplate` / `summaryTemplatePrompt`，根目录与 `chrome_extension/` 两副本逐字一致），两个页面下拉选项均从该清单渲染；非中文输出自动追加「输出语言最高优先级」覆盖段（与邮件 playbook 同一模式），30 种输出语言与全部模板可组合；模板正文中的中文小节名仅为结构模板。
  - **验证**：新增 `tests/summary-template.test.mjs`（27 项断言：模板清单 / 结构关键词 / 中英输出语言规则 / 模板优先级 / 双副本一致）；浏览器实测两页下拉、模式联动、选择记忆、真实请求携带模板 system prompt、历史标签显示。

### v0.47.3 (2026-09-28)
- **全站立体感 / 质感升级（10 套主题自动受益，阴影全部走变量）** — ① **主题色相投影**：`--shadow-1..4` 由「纯黑单层」改为「接触阴影（贴地 1px）+ 定向主投影 + 大范围环境光遮蔽」三层结构，颜色统一从每套主题自己的 `--shadow-tint-rgb` 派生——纸感白偏苹果蓝、雾霭偏靛蓝、奶油偏暖棕、晴空偏海军蓝、青屿偏松绿、板岩/午夜偏紫蓝、轨道/夜曲偏深空青蓝；浅色模式只用色相投影不加黑（保持干净通透），深色模式再叠一层纯黑做环境遮蔽。换主题时投影色温跟着换，不再是「一套黑影套 10 个主题」。② **统一受光方向**（光从左上来）：新增 4 个立体面令牌 `--bevel-top`（顶缘受光：浅色白 90% / 深色白 12%）、`--bevel-bottom`（底部接触线，让卡片有厚度）、`--inset-field`（内凹面：上方暗 + 底部受光）、`--vignette`（画布四周极淡压暗），按 `data-mode` 分浅/深两档强度。③ **新增第 8b 节「立体感增强层」**：工具按钮/胶囊/Tab/看板列按钮/幽灵按钮 → 静置 `--shadow-1` 微浮起、悬停 `--shadow-2` 抬升、**按下外阴影收起转为内凹面**（物理"按进去"）；`.theme-panel`/弹窗/抽屉抬到 4 级（`--shadow-4`），Toast 3 级；结果卡/看板列/侧栏卡统一 2 级抬升。④ **模块页联动**：英语学习 `--el-shadow-sm/md/lg/xl/hover` 从写死黑阴影改接全局色相刻度并叠顶缘受光（结果卡/历史条目/预设卡同时变立体）；任务清单分段控件凹槽由「inset 黑 + 玻璃阴影」改为 `--inset-field`；默认主题青屿的按钮 hover 与卡片 hover 并入新刻度（保留其品牌绿辉光）。改一处令牌即 10 个主题同步生效，主题块内仍保持 85 项变量自洽定义。

### v0.47.2 (2026-09-28)
- **主题集维持 10 款（浅 5 + 深 5，默认青屿 Verdant）——本版试制的 6 款网络参考配色主题已全部移除** — 曾按公开配色方案重制 **晨曦 Dawn**（Rosé Pine Dawn）、**极地 Polar**（Nord Snow Storm）、**和纸 Washi**（Kanagawa Lotus）、**东京夜 Tokyo**（Tokyo Night）、**深林 Forest**（Everforest Dark）、**玫瑰松 Rosé**（Rosé Pine）六款，实现完整（每款 85 项变量、色板、`THEME_GROUPS`/`DARK_THEMES` 注册齐全）；经评审**全部删除**，`theme.css` 与 `theme.js` 双副本已回到既有 10 款结构（`theme.css` 2382 → 2080 行、`theme.js` → 247 行），变量块/色板/注册项均无残留。
  - **保留一道安全网**：`getSavedTheme()` 为这 6 个已删 id 补了指向**现存**近似主题的兜底迁移（`lf-dawn→lf-paper`、`lf-polar→lf-mist`、`lf-washi→lf-cream`、`lf-tokyo→lf-slate`、`lf-forest→lf-nocturne`、`lf-rose→lf-midnight`）——若本地已选过这些主题，下次打开会自动落到同明暗的现存主题，不会出现「变量全部回落 `:root` + 深色被误判为浅色」的错位渲染。色值可查本次提交记录，后续想复用按 §3.4.1 的 3 处注册点贴回即可。

### v0.47.1 (2026-09-28)
- **英语学习句子模式判定加固 + 模式回显（50 词分界真正可靠）** — ① 词数/句数改用新的 `countWords` / `countSentences`：纯标点（`—`、`...`）不再被当成单词；缩写（Mr. / Dr. / U.S. / e.g.）、小数（3.14）、省略号（`...`/`…`）以及后接小写字母的句点不再被误判成句末——此前含缩写的**单个长句**会被算成 3 句以上而落进材料模式，丢掉句式/时态讲解，现在会正确按 >50 词走「重点难点单词」分支。② 提示词强化：短句分支要求「所有单词逐一讲解，一个都不要漏」；长句分支要求「只挑 8–15 个重点/较难单词，且每个都必须 `is_difficult: true` 并给出非空 `detail` 难点讲解」；句式讲解统一要求先点明句型与核心时态的英文名称（如「主从复合句 · 一般过去时」）再拆成分。③ 结果卡新增模式回显：句子较短（N 词）→「已对句中全部 M 个单词逐一讲解，其中 D 个难点单词已深入讲解」；句子较长（N 词）→「已挑选 M 个重点/难点单词讲解，其中 D 个附难点详解」；历史回放按记录里的原文重算词数，回显与学习时一致。双副本（根目录 + `chrome_extension/`）逐字同步。

### v0.47.0 (2026-09-27)
- **英语学习句子讲解按长度差异化（50 词分界）** — 句子模式（>4 词且 ≤2 句）不再受 60 词上限限制：少于 50 词对句中所有单词（去重后）逐一讲解，并对其中较难的重点单词深入讲解；多于 50 词不再逐词讲解，只挑选 8–15 个重点/较难单词。两种模式均输出整句中文翻译 + 句式讲解（结构成分分析、从句类型、时态与句型、值得注意的语法点）。难点单词在结果卡中带「难点」徽章与高亮样式，并附「难点讲解」块（难在哪、常见搭配与用法、易错点）；Markdown/HTML 笔记导出与历史回放同步保留难点标记（⭐ + 难点讲解子条目）。≥3 句的长材料仍走材料模式（全文翻译 + 关键词提取），≤4 词的单词/短语学习不变。

### v0.46.0 (2026-09-18)
- **智能翻译译文一键转微信格式（网页版 + 扩展全页）** — 智能翻译的译文区（网页 `index.html` 与扩展全页 `fullpage.html`）新增「微信格式」按钮：点击后在翻译卡片底部展开「💬 微信格式」区块，复用共享的 `markdownToWechat`（v0.45.0 结构还原版：表格文本对齐 / 标题分级符号 / 引用块 / Unicode 粗体）把译文转成可直接粘贴到微信发送的纯文本，区块内带独立「复制」按钮。**陈旧保护**：手动编辑译文、重新翻译、清空、恢复草稿时区块自动隐藏并清空，避免把过时转换结果粘进微信。至此微信格式转换覆盖 6 个模块：智能翻译、工作报告、邮件总结、AI 解析、AI 提示词、微信工具（AI 总结）。

### v0.45.0 (2026-09-17)
- **微信格式真正还原 Markdown 预览结构**（`markdown.js` 双副本，5 个模块共用）— 表格不再压成「值 | 值」管道串：按 CJK/emoji 各占 2 列计算显示宽度，超出 60 列预算时压缩最宽列并把单元格在列内折行，保持带表头分隔线的文本表格（`:---:` 对齐生效），仅列数 >6 才退回「▪ 首列 + 键：值」块；标题补齐全层级符号（h1 `【】` / h2 `■` / h3 `▍` / h4+ `▸`）；多行引用改为整块 `▎` 前缀且块内列表与序号保留，`> [!warning]` 类告警标注转成图标；加粗的 ASCII 部分用 Unicode 粗体还原（中文无对应字形，仍为普通字重）；代码块缩进不再被压平。
- **8 处历史区域统一「勾选 → 导出 MD / HTML」**— 智能翻译（网页版 + 扩展全页版）、工作报告历史总结、英语学习、邮件总结、AI 解析、AI 提示词、微信工具发送历史与总结记录。原先"一键导出全部为 JSON"的按钮按需求移除（翻译历史 / 工作记录 / 英语学习 / 邮件总结）；AI 解析的任务抽取历史转成任务表格 Markdown。
- **网页 ↔ 扩展历史同步的三处根因修复**— ① `manifest` 的 `content_scripts` 补 `all_frames: true`：index.html 内 7 个工具页都是 iframe，此前内容脚本只注入顶层帧，这些页面的记录既不上报也收不到扩展推送；② `AiService.onRecordSync` 网页分支只比较原始键，而 content.js 写的是映射后的带前缀键（`wr_work_records` / `td_todo_items`），改为同时匹配前缀键；③ index.html 顶层帧补 `record-sync` 订阅（同帧写 localStorage 不会触发本帧 storage 事件）。另修英语学习扩展页启动时无条件把本地旧副本推盖 `chrome.storage`（会覆盖网页端新记录），改为以 `chrome.storage` 为权威源、仅缺键时迁移。
- **输入内容保护原则：只有用户主动删除才清空**— 工作报告保存/更新记录后不再清空输入框，取消编辑恢复进入编辑前的内容；载入翻译历史 / 学习历史 / 编辑工作记录前弹确认，取消则完全不覆盖；任务清单 Markdown 导入取消与导入成功后保留已粘贴内容；微信工具保存任务后保留表单内容（「重置」按钮仍为主动清空）。
- **智能翻译输入区可拖拽调整高度**（默认 300px，`resize: vertical`；同时取消 flex 拉伸，否则拖拽会被拉回）。**修复切换 Markdown 预览导致中文输入法未上屏内容丢失**（预览按钮 `mousedown` 阻止默认，不再抢走输入框焦点），并补上扩展全页版与弹窗版**从未绑定的预览按钮**（MV3 迁移删掉内联 `onclick` 后未补监听）。
- **微信工具「AI 总结」按钮永久发灰修复**— 标签写死 `dim-50` 且读取失败后不恢复禁用态；改为默认可用 + 点击时校验（未读取聊天记录给出提示）+ `finally` 统一恢复。
- 顺带修复：翻译页两栏输入框与分区线错位（`theme.css` 的 `:where(textarea.md-editor){width:100%}` 使左栏溢出压线，页面内 `width:auto` 局部覆盖）；工作报告 `init()` 漏读 `work_summaries` 导致刷新后「历史总结」恒为空。

### v0.44.0 (2026-09-16)
- **同步覆盖审计 + 网页↔扩展记录互通补全** — 系统性扫描 8 模块全部存储键 vs 双向映射表 vs Drive 收集范围，补齐缺口：邮件总结草稿（`email_summary_draft`）自动保存纳入反向 relay；微信工具 5 键（服务地址/令牌/风险确认/总结语言/联系人缓存）进入 record 双向映射（`ws_api_token` 仅本地双向一致，Drive 推送仍被 SECRET_DROP 剔除）；微信工具页补网页分支 relay 与双环境实时缓存刷新。Drive 同步链路（全量收集 + 剔密）确认覆盖全部模块记录。

### v0.43.0 (2026-09-16)
- **修复英语学习页扩展环境完全失效的真正根因：MV3 CSP 阻止内联脚本** — 扩展版 `english_learning.html` 是全站唯一将全部逻辑写在内联 `<script>` 的模块页，MV3 默认 CSP `script-src 'self'` 直接阻止执行 → 配置加载/同步/全部交互在扩展环境中静默死掉（页面渲染正常极具迷惑性）。修复：998 行内联脚本提取为外部 `english_learning.js`（双副本），字体行 `onload` 内联属性同步改 `id="gfAsync"`（CSP 同样阻止内联事件处理器）。

### v0.42.0 (2026-09-16)
- **修复 Chrome 114+ onChanged 签名变更导致的全站实时同步失效** — Chrome 114 起回调第二参数由 string `'local'` 改为 context 对象，16 文件 19 处 `area === 'local'` 判断在新版 Chrome 永远为 false，所有实时监听（background 广播/content.js 中继/各页监听）静默失效。统一改为双签名兼容，旧 string/新 context 双模式单元验证通过。

### v0.41.0 (2026-09-16)
- **英语学习页接入统一配置同步通道** — 复用其他页面已验证可用的 `AiService.initConfigSync`（扩展环境 chrome.storage + 网页环境 postMessage），与既有 storage/专用监听形成多路冗余；任务清单品牌区对齐子页 hero 规格。

### v0.40.0 (2026-09-16)
- **主题体系收敛至 9 款** — 移除书斋 Study / 鎏金 Navy / 极光 Aurora 三套灵感库主题；补全 `--green/--green-a12/--cyan-a12` 缺失变量（修复"保存配置/保存今天内容"按钮透明回归）；page-hero 改横向锁定布局；字标统一 Plus Jakarta Sans 800 修复宽扁观感；英语学习页补 storage 事件通道与启动竞态守卫。

### v0.39.0 (2026-09-16)
- **全站图文标题（page-hero）体系** — theme.css 新增 `.page-hero` 组件：渐变图标砖 + 双色字标 + 功能副题 + 渐变发丝线，index/全页头升级；各子页 glyph 与功能匹配（信封/闪电/双星/文档柱图/聊天气泡）；英语学习卡内标题实色化。

### v0.38.0 (2026-09-16)
- **《页面设计评审报告》十项全量落实** — theme.css 全局层（语义刻度令牌 6 级圆角/8 级间距/4 级高度阴影/语义光/三档动效/字号刻度）；全局 `:focus-visible`（WCAG 2.4.7）；`prefers-reduced-motion` 全局动效降级；`@media print` 打印基线；6 页标题大纲补 h2 台阶；字体统一去 Sora；english_learning 去 Tailwind 硬编码色；wechat 32 处内联样式提取；断点补齐（平板档 + 触屏降级）；新建 `ai-panel.css` 抽取三页 57 条公共规则。

### v0.37.0 (2026-09-16)
- **灵感库设计体系落地（全站分批改版第 1 批）** — 新增 5 套主题（夜曲/鎏金/极光/书斋/晴空）+ 任务清单页 Bento KPI 指标卡（等宽大数字 + 渐变进度条 + 大写眉标）。

### v0.36.0 (2026-09-16)
- **新增第 7 款主题「轨道 · Orbit」** — 深空蓝黑×电光青监控面板风格，扁平卡片 + 极细描边。

### v0.35.0 (2026-09-16)
- **任务清单看板质感精修** — 渐变标题/图标砖、列顶状态色发丝线、卡片优先级左色条、玻璃分层阴影、拖拽倾斜、入场瀑布动画。

### v0.34.0 (2026-09-16)
- **任务清单看板化重设计**（Roadmaps Board 风格）— 四列看板（待办/进行中/已完成/已暂停）+ 拖拽换列 + 数据模型新增 `status/desc/icon` 字段（旧数据自动迁移）+ 顶栏统计与筛选 + 三弹层交互；存储键不变，Google Drive 云同步零改动。

### v0.33.0 (2026-09-15)
- **云同步抽屉质感升级** — `cloud-sync.js` 抽屉重构为**主题自适应玻璃拟态**：渐变头部图标 + 状态胶囊（绿/橙/红圆点随备份状态变化）、强调条分区标题、卡片化字段、渐变主按钮与悬浮微动效、快照行文件图标、定制滚动条、抽屉/弹窗/toast 统一 blur+saturate 质感。修正此前硬编码深色叠加导致**浅色主题下输入框/按钮偏暗**的问题（`--bg-card`→`--bg-card2`），6 款主题明暗两系均协调；滑入动画改用 `transform` + cubic-bezier 更顺滑。

### v0.32.0 (2026-09-15)
- **云同步入口统一** — 移除微信工具页内联的「数据与云同步」卡片及其目录选择模态，改为与其他模块页完全一致：点左下角「☁」胶囊滑出 `cloud-sync.js` 抽屉（同一套 API，单一入口）。`data-sync.js` 不再在微信页隐藏胶囊，全部页面（含微信工具页）统一；页面特有的「一键拉起服务」按钮挪入「定时服务连接」区。净删重复代码 ~200 行。

### v0.31.0 (2026-09-14)
- **全模块云同步控制** — 新增自包含组件 `cloud-sync.js`：工作报告/任务清单/英语学习/邮件总结/AI解析/AI提示词/主页 与微信工具页一样，点各页左下角「☁」胶囊即滑出**云同步抽屉**（Drive 路径 + 内嵌目录选择弹窗、自动备份开关、立即备份、从 Drive 恢复、快照逐个下载/恢复、导入/导出本地 JSON、开机自启），无需跳转即可在任意模块页管理同步。数据本就在备份包内，至此每页都有完整控制入口。
- **验证** — 全模块编译/语法通过；e2e 46 项、逻辑 8 项、清洗 7 项全绿。

### v0.30.0 (2026-09-14)
- **跨平台化：微信工具服务支持 Windows / macOS / Linux** — 服务本体（调度/REST/云同步/页面）纯标准库跨平台；发送锁 `msvcrt`/`fcntl` 双实现；开机自启按 OS 注册（Windows 计划任务 / macOS launchd / Linux systemd --user）；新增 `start_wx_scheduler.sh`（macOS/Linux 启动脚本，自动定位 python3 + 端口检查）。默认发送通道按系统自动选：Windows=`psauto`（已真机验证）、macOS=`macauto`（osascript + System Events）、Linux=`linuxauto`（xdotool）——**后两者为实验性实现，需在真实 Mac/Linux 桌面验证**（权限、窗口类名、快捷键）。
- **各模块云同步状态可视化** — `data-sync.js` 在除微信工具页外的所有页面（工作报告/任务清单/英语学习/邮件总结/AI解析/AI提示词/主页/扩展）注入「☁ 云同步」状态胶囊（左下角，点击直达控制中心）：实时显示 已同步时间 / 未配置 Drive / 服务未启动，60s 刷新。六大模块数据本就在备份包内，至此状态可见。
- **聊天记录总结的平台边界（如实说明）** — 微信本地库解密目前仅 Windows 有成熟方案（wechatauto-replica）。非 Windows 机器：① 总结记录经 Drive 同步后**全平台可查看**；② 任意设备可经局域网直接访问 Windows 主力机服务（`http://<主力机IP>:8765/`）**使用总结功能**；③ `wx_reader` 在非 Windows 给出上述指引而非报错。Linux 无官方 Google Drive 客户端——同步能力以 Windows/macOS 为主，Linux 建议经局域网访问主力机服务。
- **验证** — 全模块编译/语法通过；e2e 44 项、逻辑 8 项、清洗 7 项全绿；Windows 端功能回归通过（mac/linux 驱动待用户在对应设备实测）。

### v0.29.0 (2026-09-14)
- **新增：数据与云同步（Google Drive）** — 全部数据本地存储，`wechat_scheduler` 服务升级为同步枢纽（`sync.py`）：各页面经新注入的 `data-sync.js` 静默推送浏览器数据（localStorage 全量 + 扩展环境 chrome.storage），服务合并微信任务/发送历史/AI 总结为备份包写入 Google Drive 桌面客户端同步文件夹——**自动备份**（变化去抖 5s）+ 每日快照保留 14 份 + `latest.json`；「微信工具」页新增「数据与云同步」卡片：Drive 路径配置（保存即试写）、自动备份开关、立即备份、快照列表逐个下载/恢复、从 Drive 恢复、导入/导出本地 JSON。⚠️ 备份包**永不包含 API Key 与服务口令**（客户端与服务端双重剥离，e2e 有零泄露断言），新设备恢复后重填一次 Key。
- **新增：微信服务免手动启动** — 微信工具页「注册开机自启」一键注册 Windows 登录计划任务（服务生成静默 vbs，免再开 bat 窗口）；可选「一键拉起服务」：`chrome_extension/install_native_host_win.bat <扩展ID>` 注册 native host 后，页面检测到服务未运行时经扩展原生通道静默拉起（端口探测防重复启动）。
- **移除：热点雷达模块整体下线** — 页面（两份）、Tab、Side Panel/Popup 入口、`RECORD_SYNC_KEYS` 映射与 content 启动拉取键全部移除；历史 changelog 保留记录。模块数 9 → 8。
- **验证** — e2e 扩至 **44 项**（新增 Drive 设置校验/浏览器数据脱密/备份落盘/零密钥泄露/删任务后从备份恢复/快照列表/autostart 查询）；逻辑与清洗单测全绿；代码层 `hotnews` 零引用。

### v0.28.0 (2026-09-13)
- **新增：聊天记录 AI 总结**（微信工具页新面板）——选取个人好友或群聊的指定时间段（今天/昨天/近3天/近7天/自定义），经 `wx_reader.py` 用 wechatauto-replica **本地解密**读取微信消息库（首次约 20s 密钥提取，之后秒级；引用/卡片消息自动清洗协议 XML 噪音只留语义文本，含双重转义），一键交 AI 输出三段式总结：📌 内容重点 / ✅ 待执行任务（表格含责任人·优先级·截止时间）/ ⏰ 关键时间点。**输出语言可选 10 种全球常用语言**（中/英/日/韩/法/德/西/俄/阿/葡，与工作报告同一份语言表）；**「清除」按钮**一键清空本次加载的记录与结果；总结记录服务端留存多端一致（展开回看/单条删除/清空）。结果可复制、转「微信格式」——展开区结构、样式与文案**与工作报告页完全一致**（独立复制按钮、新结果自动重置）。语料 6 万字符预算保首尾。
- **新增：发送历史管理**——每条历史自动迁移出 `id`，支持行内 ✕ 单条删除与面板「清空全部」（不影响任务）；面板标题实时显示条数。
- **优化：会话联系人自动加载**——点开会话输入框即弹出联系人/群列表（10 分钟本地缓存，重启后聚焦空列表即时触发拉取，不再需要手动等待）。
- **新增：总结结果下载**——「下载 Markdown」导出原始语法文件；「下载 HTML」生成独立排版报告（共享 `renderMarkdown` 渲染含任务表格，附会话/时间范围/条数元信息头，浏览器直接打开/打印转发）。
- **改名：模块「微信定时消息」→「微信工具」**——网页 Tab、页面标题、Side Panel「工具」Tab、Popup 入口同步更名（内部 id/文件名不变）。
- **验证**——e2e 扩至 **31 项**（新增 messages 时间参数/错误路径、summaries CRUD、历史删除）+ `test_wx_reader_clean.py` XML 清洗 5 项；真机验收：群聊读取 XML 残留清零、假 AI 端点跑通「配置→读取→总结→微信格式→复制」全链、语言下拉与清除交互通过。

### v0.27.0 (2026-09-13)
- **新增：第 9 个模块「微信定时消息」** — 网页版第 9 个 Tab + 扩展 Side Panel「定时」Tab + Popup 入口按钮。定时向指定微信好友/群发送**文字 + 图片/文件**；支持一次性 / 每天 / 每周几 / 每月 / 每年五种调度（生日纪念日、2-29 只在闰年、当月无此日可选提前月末或跳过）、`{target}{date}{time}{note}` 占位符；管理页含服务连接自检、**环境体检**（微信窗口/锁屏/定位模式/版本）、联系人输入、任务启停 / **演练**（真实打开会话+输入框回读校验但不发送）/ 立即发送 / 编辑 / 删除、发送历史（补发/手动/演练/放弃/失败原因标记）与首次使用风险确认。
- **新增：本机服务 `wechat_scheduler/`（纯 Python 标准库，默认通道零 pip 依赖）** — 发送引擎移植自真机打磨的 wxtimer：`scripts/WeChatAuto.ps1` 用系统 PowerShell（UIAutomation + Win32）**模拟点击与粘贴**操作微信窗口（不注入、不 hook、不改协议），带哨兵式剪贴板回读校验、前台断言、锁屏/登录窗识别、首次发送 8 秒倒计时（Esc 取消）、单实例发送锁。可选通道 `--sender wechatauto`（额外提供联系人列表）与 `--mock`（演示）。串行限速防风控；REST API 带 CORS，可选 `--token`。
- **电脑与手机局域网共用** — 服务把整个项目静态托管为 `http://<电脑IP>:8765/`，手机浏览器直接访问全部页面；任务数据存于服务端，多端管理天然一致（不经 localStorage 同步体系，无需扩展桥）。
- **补发窗口与放弃留痕** — 关机/锁屏/掉线期间无法发送；恢复后在补发窗口（默认 240 分钟可调）内补发最近 1 次并加「【补发】」前缀，超窗或同一计划点连败 5 次则放弃并在历史留痕，绝不轰炸收件人；一次性任务发完/放弃后自动停用。
- **验证** — `tests/test_scheduler_logic.py`（五种调度/校验/clamp/闰年纯函数）与 `tests/wx-scheduler-mock.e2e.mjs`（mock 端到端 19 项：CRUD/到点触发/手动发送/窗口内补发/超窗放弃/演练拒绝/静态托管/路径穿越）全数通过；管理页真实浏览器冒烟；PS 驱动在本机真环境跑通体检（识别微信 4.1.13.65、PS 5.1 FullLanguage、窗口状态判定准确）。
- **⚠️ 风险与约定** — 非官方自动化有风控风险，重要账号先小号验证；微信 4.x 界面自绘无法核对会话标题，**务必给定时对象设唯一前缀备注名**（如 `定-妈妈`，同时避开搜索下拉「搜一搜」抢回车的坑）；首次真实发送默认 8 秒倒计时。完整教程（demo 截图、演练流程、options 校准参数、退出码表、FAQ）见 `wechat_scheduler/USAGE.md`。

### v0.25.11 (2026-09-11)
- **新增：四个模块「微信格式」一键转换（工作报告 / 邮件总结 / AI 解析 / AI 提示词）** — 结果区按钮行新增「微信格式」按钮，点击后在该页结果下方展开纯文本区域并提供「复制」，可直接粘贴到微信发送。微信不渲染 Markdown，转换会去掉语法符号但保留 emoji 与层级结构：标题去掉 `#` 保留 emoji、无序列表转 `•`、任务列表转 `☑/☐`、加粗编号 `**1. 标题** 详述` 转「1. 标题：详述」、引用转「「」」、表格转「值 | 值」、链接转「文本（url）」。emoji 全程按字符串级处理（不拆四字节代理对），仅清除微信会显示成方框/分离字符的隐藏字符（变体选择符 `U+FE0E/FE0F`、零宽连接符 `U+200D`、键帽包围符 `U+20E3`）；代码块保留正文且不加缩进，生成的提示词可直接使用。转换实现提升到共享 `markdown.js`（`window.markdownToWechat`），网页版与扩展副本共用一份。
- **新增：智能翻译原文输入框复制按钮** — 网页版与扩展（弹窗 / 全屏页 / 侧边栏）左侧原文工具条新增复制按钮，一键复制原文（空输入时提示且不覆盖剪贴板）。
- **修复：工作报告「总结输出语言选 English 却输出中文」** — 根因是配置同步：`applySyncedConfig` 每次收到插件广播都把 `config.outputLang` 重置为 `zh` 且从不回写下拉框，界面显示 English 而生成时读到的却是 `zh`，于是走了中文 prompt 分支。现生成时以下拉框当前值为准，配置同步只更新 Base URL / API Key / 模型并保留语言偏好、回写下拉框。
- **修复：粘贴按钮每次都弹剪贴板授权框** — `navigator.clipboard.readText()` 受权限门控：`file://` 页面属不透明来源、浏览器不保留其授权，故每次调用都会弹框；扩展页同样弹框（manifest 未声明 `clipboardRead`）。现扩展声明 `clipboardRead` 权限，网页版经内容脚本 `read-clipboard` 桥用 `execCommand('paste')` 代读剪贴板（一键粘贴且不弹框）；无扩展或权限为 `prompt` 时改为聚焦输入框并提示按 `Ctrl+V`，**任何情况都不再触发授权对话框**。扩展全屏页 / 侧边栏改用 `execCommand('paste')` 优先、`readText` 兜底。⚠️ **需在 `chrome://extensions` 重新加载扩展**（新增权限）。
- **新增：Popup「打开本地网页版」入口** — Popup 头部新增按钮，一键在新标签页打开本地 `index.html`；路径可在设置面板「本地页面路径」中修改（默认指向仓库内 `index.html` 的本地路径），未开启「允许访问文件网址」时给出开启指引并提示失败原因。
- **修复：首开配置竞态** — 页面初始化时主动向扩展请求一次配置（`request-config` 握手），绕开 content script 异步写 `localStorage` 可能晚于页面初始化读取的竞态；无扩展环境无人应答，零副作用。
- **manifest 版本号** 同步至 0.25.11（便于确认加载的是新副本）。

### v0.25.10 (2026-09-06)
- **修复：关闭「启用划词翻译」保存后图标仍出现** — 根因不在开关逻辑，而在存储：除扩展弹窗「保存设置」写入完整配置外，侧边栏保存、AI 解析/提示词/热点雷达保存（`AiService.saveConfig`）、以及网页设置页（经 `content.js → background` 反向同步）写入的都是**只含 Base URL / API Key / 模型的新对象并整体替换** `chrome.storage.local.config`，把弹窗保存的 `enableSelectTranslate` 静默抹掉；划词判定为「非 false 即显示」，字段丢失后功能"复活"（`sourceLang/targetLang` 同遭丢失）。修复：上述局部保存路径全部改为**读取-合并-写入**（`chrome_extension/background.js`、`sidepanel.js`、两份 `ai-service.js`），不再整替换 config。
- **修复：严格 CSP 站点上划词翻译报「Failed to fetch」** — 划词请求原为内容脚本在页面上下文直接 `fetch()`，受所在页面 CSP `connect-src` 约束，在配置严格 CSP 的文档站/企业站必然被浏览器拦截（同一配置在弹窗内翻译正常）。修复：划词请求改经 background 代理桥（`linguaflow:proxyFetch`，与网页版同一通道，免页面 CSP）代发；URL 归一化、推理模型门控、400 去参重试全部保留，网络/CSP/后台失效类错误改为可行动中文诊断，API 4xx 仍透传业务错误。

### v0.25.9 (2026-09-05)
- **英语学习长内容模式重设计** — 句子/段落输入（>4 词）现在要求模型返回 `{translation, words}`：结果区先展示**全文中文翻译**卡片，再展示**最多 20 个**较难词汇的完整学习卡片（原为最多 15 个且无翻译）；每个词汇卡片标题右侧新增喇叭按钮，点击朗读该词（复用发音面板的音色/语速设置，事件委托实现、CSP 合规）。
- **学习历史与学习时展示一致** — 修复材料模式从历史恢复时显示 AI 原始 JSON 串的问题：历史条目改存**结构化解析结果**（而非 AI 原文），恢复时走与学习时相同的 `displayResult` 渲染管线；旧格式条目自动按 Markdown 兜底兼容。「保存今天内容」导出（md/html）改为从结构化数据直接生成（旧版对渲染后 HTML 做正则提取，早已与渲染结构脱节导致导出空壳），材料模式导出含全文翻译；顺带删除 4 个仅服务旧导出的死函数。
- **修复：「清空所有」误删学习历史** — 学习内容区的清空按钮多删了 `learningHistory` 键，导致学习历史被一并清空，已移除；清空操作改为写入空状态并经 `elRelayRecord` 同步（原先仅 removeItem，扩展环境下 chrome.storage 旧数据会在重开页面时"复活"），历史区「清空全部」同类问题一并修复。学习内容区「清空所有」按要求取消确认弹窗，点击即清空。

### v0.25.8 (2026-09-05)
- **热点雷达检索引擎切换为 Tavily** — 卡片刷新链路重构为三步：① AI 按卡片提示词提取 3-5 个核心搜索关键词（含同义词/相关词，按提示词缓存 30 分钟）；② 逐词调用 Tavily 新闻搜索（`api.tavily.com/search`，2 天时间窗，按关键词缓存 5 分钟；该端点 CORS 开放，**网页版浏览器直连、无需安装扩展**）；③ AI 按「时效性（24 小时内优先）/ 热度（出现频次与讨论量）/ 影响力（涉及范围）」三维度打分（权重 40/30/30），归类为**不超过 10 个主题**，每条输出 **标题（中文）/ 40 字摘要 / 来源 / 热度评分（0-100）**。卡片新增主题分组小标题、搜索词条、摘要与发布时间展示。
- **新增「网页搜索（Tavily）」设置区** — 雷达设置卡新增 Key 输入（`tvly-` 前缀校验 + 连通测试按钮），存 `hn_tavily_key` 并接入全端记录同步体系（与卡片记录一样双向互通，免费 Key 在 tavily.com 申请）；未配置时引导自动展开。
- **移除热榜聚合与必应搜索层** — 60s/UApi 热榜板块与必应 RSS 通道整体退役（AI 网关 + Tavily 检索质量更高且不再依赖公共代理）；历史旧格式卡片自动兼容展示，刷新后升级为新格式。

### v0.25.7 (2026-09-03)
- **英语学习支持长材料输入** — 修复「输入整段英语内容只输出一个单词」：此前提示词模板只针对单个单词，粘贴长文时模型只挑一个词出卡。现按输入长度自动分流：≤4 词保持单词/短语学习（原行为）；超过 4 词自动切换**材料模式**——提取材料中的关键词汇（按重要性排序，最多 15 个，优先较难/专业/关键词条目），逐词生成完整学习卡片（音标/词性/释义/用法/例句/同反义词/记忆技巧），顶部带提取摘要与序号。学习历史为材料模式显示短标签（「xxx 等 N 词」），点击仍恢复完整原文与结果。仅改动英语学习模块（两副本同步），对其他模块零影响。

### v0.25.6 (2026-09-03)
- **变更：邮件总结恢复一次性输出** — 应用户反馈撤销 v0.25.5 的流式逐行上屏：总结改为非流式请求，等待完整结果后一次性渲染；等待期间仅显示耗时（「生成中… 已用时 Xs」），取消按钮保留（直连通道可取消）。URL 归一化、推理模型参数自适应、400 去参重试、SW 保活心跳等 v0.25.5 兼容性修复全部保留。流式基础设施（`proxyFetchStream` 与桥接分片协议）保留但休眠，无任何模块使用，对其他 7 个模块零影响。

### v0.25.5 (2026-09-03)
- **修复：邮件总结超长 PDF「API 服务无法访问」** — 网页版 + Token Plan 等慢网关时，6 万字符的**非流式**生成常需 10 分钟以上：连接长期无字节流动会被网关/中间层当作空闲连接掐断，或先撞上页面侧 600 秒桥接总超时。现邮件总结改走 **SSE 流式**：字节持续流动从根本上避免连接被掐，以「180 秒空闲超时」取代总超时，生成过程实时上屏（已接收 N 字 · 用时）并支持**一键取消**；桥接链路新增分片传输通道（`bridge-fetch-stream` 长端口，background 流式转发），任一分片前失败自动降级回非流式旧路径（600s 兜底），中断时保留已生成部分。
- **修复：扩展端邮件总结「无法加载文件」** — 根因是 `english_learning` 的 storage 适配器把 chrome.storage 的**对象**未经序列化写进 localStorage（变成字符串 `"[object Object]"`），且其监听器覆盖所有同步键，毒化了扩展全部页面共享的 localStorage；邮件总结页顶层的 `JSON.parse` 无防护直接崩掉整个模块，所有按钮（含「选择本地文件」）失效。修复：污染源改为序列化写入；邮件总结/智能翻译/英语学习的历史与配置读取全部加容错解析（脏数据安全降级，不再崩页面）。**提示：更新代码后需在 chrome://extensions 点击「重新加载」**；manifest 版本号已从 0.20.0 同步到 0.25.5，便于确认加载的是新副本。
- **全模型兼容统一** — 此前 URL 归一化与推理模型参数自适应只覆盖 AI 解析/提示词/热点雷达/邮件总结，本版推广到剩余全部 AI 调用点：智能翻译（index.html / 扩展弹窗后台 / 全屏页 / 划词翻译）、工作报告（两份）、英语学习（两份）。统一内容：`buildUrl` 归一化（全角「：／」、尾斜杠、误填重复端点——智谱多级路径 / Token Plan 最易踩）；`isReasoningModel` 门控（deepseek-reasoner / qwq / thinking 等不再发送 temperature / max_tokens）；400 报错含 temperature 时自动去参重试一次。
- **修复**：英语学习「测试连接」使用了不存在的 `response.textAsync()` 导致必然失败；扩展版热点雷达 3 处把响应包装的 `text` 方法当属性用（桥接/必应搜索/模型列表路径）；5 个扩展页面的 Google Fonts `onload` 内联事件被 MV3 CSP 拦截（改由 JS 切换，控制台不再报错）。
- **新增：主设置面板「获取模型列表」** — index.html 的 API 设置面板新增该按钮（与热点雷达同模式）：请求 `{Base URL}/models` 自动补全模型 ID，Token Plan / 智谱编码计划等只认专属模型 ID 的网关直接受益；模型列表请求经代理桥，无 CORS 端点网页版同样可用。
- **新增 `tests/`**：`stream-and-url.test.mjs`（虚拟沙箱验证 URL 归一化、SSE 分块截断/CRLF/[DONE]/reasoning_content、桥接流式分片/取消/降级）、`pdf-parse.test.mjs`（用页面同一份 pdf.js 验证 PDF 提取管线）。

### v0.25.4 (2026-09-03)
- **修复：邮件总结超长 PDF 报「桥接请求超时」** — 网页版经代理桥调用无 CORS 端点（如阿里云 Token Plan）时，页面侧超时原为 **120 秒**（`ai-service.js` 的 `bridgeFetch`）。而 PDF 邮件线程最多会发送 6 万字符（`email_summary.js:376`），慢网关非流式生成常需数分钟，于是在正常返回前就被误判超时。现放宽为 **600 秒**（网页版与扩展版两份 `ai-service.js` 同步修改）。DeepSeek 等开放跨域的端点直连成功、根本不走桥，因此此前只有 Token Plan 暴露该问题。
- **实测排除「MV3 service worker 被终止」假设** — 排查初期曾疑为 background SW 在 30 秒空闲后被 Chrome 终止、`sendResponse` 丢失。用真实 Chromium + 真实未打包扩展 + 故意不回 CORS 头的模拟端点实测：在途 fetch **45s / 300s / 420s** 三档均完整回传响应、连接未被中断。确认 SW 不是成因，**因此未添加任何 SW 保活代码**（避免留下指向错误原因的误导性实现）。
- **文档更正**：千问**标准 API** 端点 `dashscope.aliyuncs.com/compatible-mode/v1` 实测 CORS 开放（预检 200 + `Access-Control-Allow-Origin: *`），网页版可直连。此前 v0.22.3 的「阿里云未开放浏览器跨域」表述过宽——仅 **Token Plan 专属网关**如此。提供商表已新增实测跨域列并区分两类端点。
- **新增 `tests/`** — `bridge-timeout.test.mjs`（虚拟时钟，毫秒级守卫代理桥超时；对旧版 120s 会正确报红）、`bridge-long-request.e2e.mjs`（真实浏览器验证 SW 长时间在途 fetch 存活，是 600s 取值的依据）。

### v0.25.3 (2026-09-02)
- **修复：刷新页面后同步的记录消失** — content script 原为 `document_idle` 注入（页面脚本可能先读取了过期的 localStorage），且页面关闭期间在另一端产生的记录不会到达本页。修复：
  - content script 改为 **`document_start` 注入**（先于页面任何脚本执行）
  - 注入时**启动拉取**：把 chrome.storage 中的全部 15 个同步记录键预先写入 localStorage（扩展为权威源），页面初始化读到的必然是最新数据——跨端产生的记录刷新后依然存在
  - 同时根除英语学习页「初始化拷贝用空数据反向清空共享记录」的数据丢失路径
- 智能翻译历史归一化：扩展弹窗来源的条目自动回填旗帜/时间字段（按语言代码查询），跨端显示一致

### v0.25.2 (2026-09-02)
- **三端（网页 / 扩展弹窗+后台 / 侧边栏）记录实时相互同步补全** — v0.25.0 管道已通数据层，本版补齐全部页面的**实时刷新监听**：
  - 新增 `AiService.onRecordSync(key, cb)` 统一监听 API（网页经 content.js 的 record-sync 消息 + storage 事件兜底；扩展经 chrome.storage.onChanged）
  - 接入：工作报告（记录+总结列表）、邮件总结（历史列表）、英语学习（历史列表）、AI 解析与 AI 提示词（历史列表，不覆盖编辑中的草稿）
  - 此前已实时：任务清单、热点雷达、智能翻译历史 —— 至此所有记录模块在三个端均为跨端实时同步

### v0.25.1 (2026-09-02)
- **修复：iframe 页面的记录反向同步不生效** — content script 默认只注入顶层帧，热点雷达/任务清单等 iframe 页面发出的反向同步消息无人接收（仅顶层页面的智能翻译同步正常）。现所有反向汇报消息统一改发 **window.top**，14 处中继点全部修复——任务清单/热点雷达等嵌套页面在网页版的记录变更可同步到扩展侧
- **所有历史记录支持导出到本地** — 各模块历史区新增「导出」按钮，一键下载 JSON 文件（ai-toolbox-<模块>-<日期>.json）：智能翻译历史、工作报告记录+总结、邮件总结历史、英语学习历史、热点雷达卡片（任务清单原有 Markdown/ics 导出不变）

### v0.25.0 (2026-09-02)
- **记录全端双向同步** — 网页版与扩展的记录（此前各存各的）现全量互通：任务清单、热点雷达卡片、智能翻译历史/草稿、工作报告记录与总结、邮件总结历史、英语学习历史与内容、AI 解析/AI 提示词状态
  - 机制：网页写入记录 → content.js 中继写 chrome.storage（扩展侧同步）；扩展写入记录 → background 广播各标签页 content.js 写入对应 localStorage（网页侧同步，自动触发页面既有 storage 监听刷新）
  - 实时刷新：任务清单、热点雷达、智能翻译历史（跨端变更即时上屏）；其余模块为落盘同步（数据已互通，刷新页面即可见）
  - 映射表集中于 background.js（chrome.storage 键 ↔ localStorage 键，含 td_/wr_ 前缀差异与 popup 的 history/draft 键名差异），新增需同步的记录只需在表中加一行
- 依赖：网页版记录同步需扩展已安装且允许访问对应页面（file:// 需开启「允许访问文件网址」）

### v0.24.2 (2026-09-02)
- **Token Plan 等无跨域端点全面接入代理桥（全模块覆盖）** — 修复 index.html 智能翻译 Tab 使用 Token Plan 报「无法连接 API（CORS）」：此前代理桥仅覆盖 ai-service 调用方（AI 解析/提示词/热点雷达），智能翻译及工作报告/邮件总结/英语学习页仍用各自独立的 fetch。现全部接入：
  - `AiService.proxyFetch` 返回值改为 fetch Response 兼容（ok/status/text()/json()），各页面 AI 请求统一经 `proxyFetch`（网页直连失败自动走扩展代理桥）
  - index.html / 工作报告（×2）/ 邮件总结（×2）/ 英语学习（×2）共 7 个页面全部引入 ai-service.js 并完成接入
  - 至此 DeepSeek 与阿里云 Token Plan 在**网页版与扩展的所有 AI 模块**均可使用（网页版需扩展已安装且允许访问对应页面）
- english_learning 两份副本内联/外部 JS 保持逐字一致（已校验）

### v0.24.1 (2026-09-02)
- **修复卡片刷新报错「(g || []).forEach is not a function」** — v0.24.0 引入的搜索层合并时，误把 fetchPool 返回的候选池对象当数组传入 mergePools；已修正调用点并给 mergePools 增加数组防御（非数组静默跳过）

### v0.24.0 (2026-09-02)
- **热点雷达升级为真正的「全网搜索」** — 候选来源由「10 个热榜板块」扩展为双层结构：
  - **热榜层（14+ 板块）**：新增虎扑 / 微信读书 / 掘金 / 澎湃新闻（UApi 共 14 板块 + 60s 6 板块，多源合并去重）
  - **搜索层（按卡片提示词实时搜索）**：每张卡片检索时以提示词为查询词请求**必应搜索 RSS**（10 条真实全网结果，含直链与网页摘要），经扩展代理桥免跨域；搜索结果与热榜条目合并去重后交给 AI
  - AI 筛选提示词区分两类候选：必应搜索结果天然切题优先保留，热榜条目按语义筛选；搜索层失败自动降级为纯热榜模式（可容忍）
- 端到端实测：14 板块 169 条热榜 + 必应搜索层 → qwen3.7-max 筛出 10 条强相关 AI 热点并附理由

### v0.23.2 (2026-09-01)
- **修复热点雷达「AI 返回格式异常 / 筛选结果为空」** — 两处根因：
  - 候选池缺垂直板块：原回退链「首个源成功即返回」导致池里只有微博/知乎等综合热榜，几乎没有科技条目，科技类提示词必然筛出空数组。现改为**多源并行合并**：60s 综合榜 + UApi 全板块（IT之家/36氪/B站/百度等，经直连/扩展桥/公共代理任一可用通道）合并去重，实测 124 条、10 个板块
  - 空结果被误报为错误：模型严格输出 `[]`（无强相关条目）属正常结果，现优雅呈现「AI 未在候选热榜中发现与提示词强相关的条目，可放宽提示词重试」，不再报格式异常；JSON 解析增加尾逗号容错，解析失败时原始返回输出到控制台便于排查
- 端到端实测（qwen3.7-max + 124 条合并池）：「关注 AI 与大模型」提示词筛出 5 条强相关热点并附理由，宁缺毋滥生效

### v0.23.1 (2026-09-01)
- **修复：iframe 中的页面（如 index.html 的热点雷达 Tab）代理桥不可用** — content script 默认只注入顶层帧（manifest 未开 all_frames），桥消息发往 iframe 自身 window 时无人应答。现改为：桥请求发往 **window.top**（content script 必在顶层），content.js 用 **e.source**（发起请求的帧）精准回包——嵌在 index.html 里的热点雷达等 iframe 页面经桥直连无 CORS 端点（Token Plan）恢复可用。已用「iframe + 模拟 content script + 真实 HTTPS 请求」端到端验证协议全通
- 热点雷达错误提示更新：桥不可用时提示安装扩展并开启「允许访问文件网址」

### v0.23.0 (2026-09-01)
- **配置全端双向同步** — 修复反向缺口：网页版（index.html 设置面板 / 热点雷达配置区）保存配置后，经扩展 content script 中继写入 chrome.storage，弹窗/侧边栏实时同步；此前仅扩展→网页单向同步。任一端保存，网页版全部页面 + 扩展弹窗 + 侧边栏即刻生效
- **网页版跨域代理桥** — 无 CORS 头的端点（如阿里云 Token Plan）网页版从此可用：页面请求失败时自动经扩展 background（host_permissions 免跨域）代理转发，AI 调用、模型列表获取、热榜抓取全链路打通（需扩展已安装且允许访问对应页面，file:// 页面需开启「允许访问文件网址」）
- **热点雷达设置卡合并** — 「API 配置」与「创建卡片」合并为一张「雷达设置」卡（子区标题 + 配置状态 chip + 分隔线），消除两卡堆叠的拥挤感；配置状态一眼可见（已配置显示 模型@主机）
- **热点相关性强化** — AI 筛选改为「宁缺毋滥」：只保留与提示词强相关的条目，不足 10 条时返回实际数量而非硬凑；每条附入选理由（显示于标题下方），相关条目较少时卡片底部明确提示

### v0.22.3 (2026-09-01)
- **热点雷达适配阿里云 Token Plan 等专有网关**：
  - API 配置区新增「**获取模型列表**」按钮：自动请求 `{Base URL}/models`，模型输入框变为自动补全下拉（Token Plan 网关仅支持特定模型 ID 如 `qwen3.6-flash` / `qwen3.7-plus` / `glm-5.2`，填经典名 `qwen-plus` 会报 Model not exist）
  - 错误提示针对性引导：模型不存在 / Key 无效 / 网络失败（含跨域说明）分别给出对应解决路径
  - ⚠️ 已知限制：阿里云 Token Plan 网关未开放浏览器跨域（无 CORS 头、预检 401），**网页版无法直连，请在 Chrome 扩展内使用**（扩展经 host_permissions 免跨域）；DeepSeek / 智谱等开放跨域的端点网页版不受影响
    - 📌 **v0.25.4 更正**：本条结论仅适用于 **Token Plan 专属网关**。千问标准端点 `dashscope.aliyuncs.com/compatible-mode/v1` 实测 CORS 开放（预检 200 + `Access-Control-Allow-Origin: *`），网页版可直连、无需扩展。详见「支持的 API 提供商示例」表

### v0.22.2 (2026-09-01)
- **热点雷达新增内置 API 配置区** — 独立打开页面（file:// 等）时读不到插件配置也能直接使用：页首新增「API 配置」折叠卡（Base URL / API Key / 模型 + 保存/清除），复用 `AiService.saveConfig` 写入 translate_config / chrome.storage，与插件弹窗及其他页面实时互通；未配置时自动展开引导，保存后自动重试此前因未配置而失败的卡片；卡片错误提示同步指引导语

### v0.22.1 (2026-09-01)
- **修复网页版热榜抓取失败** — 原 vvhan 聚合接口已失效（跨域/不可达），热点雷达数据源重建为多级回退链：
  - 首选 **60s 分板块热榜**（微博/知乎/抖音/头条/IT之家/36氪，CORS 开放、网页与扩展均可直连，含热度值与原文链接；官方限速严格，已做串行抓取 + 429 退避重试）
  - 备选 **UApi 热榜**（百度/B站/腾讯新闻/少数派等更多板块：扩展内免跨域直连；网页版经公共 CORS 代理多级回退）
  - 最终兜底 **60s 日报**（真实每日新闻，CORS 开放、稳定可用）
  - 任一数据源成功即返回候选池（最低 20 条），全部失败才显示错误态；失败原因控制台分级输出便于排查

### v0.22.0 (2026-09-01)
- **新增「热点雷达」模块（第 8 个 Tab）** — 卡片式全网热点监控：
  - 用户创建多张热点卡片，每张卡片配置一个提示词（用于 AI 归类筛选，如「关注 AI 与大模型相关的热点」）
  - 两段式检索：实时抓取微博/知乎/百度/抖音/B站/头条/IT之家/36氪/虎嗅等全网热榜真实数据（免费聚合接口，无需密钥），再由已配置的大模型按提示词筛选排序出 Top 10 —— 真实数据 + AI 归类，不编造新闻
  - 卡片样式对齐热榜产品：排名 1/2/3 色阶、来源标签、标题可点击跳转原文、右对齐热度值（自动格式化 万/亿）、页脚显示更新时间
  - 每张卡片独立刷新按钮（重新抓取 + AI 重新筛选，AI 异常自动重试一次）+「全部刷新」；卡片增删改与结果通过 chrome.storage / localStorage 跨页面同步
  - 网页版第 8 个 Tab、Side Panel 第 8 个 Tab（懒加载）、Popup 头部新增入口按钮；复用 ai-service.js 配置同步（插件配置保存后即时可用）
- 内部机制：hotnews 页面沿用 v0.21「单一连贯样式层」架构（6 主题明暗自适应、零内联事件，MV3 CSP 兼容）

### v0.21.0 (2026-09-01)
- **任务清单页 Dashboard 重设计** — 统计概览前置 + 多面板网格布局：顶部 4 张 KPI 统计卡（今日进度环 / 今日到期 / 已完成 / 全部任务），快速添加卡 + 任务面板卡 + 右侧同步指南卡；任务项左侧优先级色条、动画 checkbox、元信息 chip 化、hover 上浮；过滤 pills 分段控件化、同步按钮统一幽灵风格 + 主题色图标；样式整体重写为单一连贯层（移除旧基础层 + 两个 UI 精修覆盖层），全变量跟随 6 款主题明暗自适应
- **英语学习页重设计（两份副本统一）** — 修复根目录版硬编码橙黄色板不跟随主题的问题：`--el-*` 变量全量映射全局主题变量；预设供应商改为横向 chip 行；词头卡改品牌渐变底（修复浅色主题下白字对比度不足）；页面 CSS 两份副本（网页版 / 扩展版）统一为完全一致；顺带消除根目录版与扩展版的 JS 分叉（根目录内联 JS 同步扩展版修复：历史 rawContent 重渲染、fetch 错误处理、结果卡 SVG 主题色描边），并清理导出模板中错位粘贴的精修层 CSS
- **Side Panel 外壳重写** — `sidepanel.css` 由 3 层叠加（581 行）重写为单一连贯层：全部 `--sp-*` 令牌映射全局主题变量，修复「外壳背景不随主题变化」与暗色下 tab 硬编码 `#818CF8` 的作用域 bug；Header 收敛为玻璃底 + 单条发丝线（移除互相竞争的多重装饰）；Tab 栏改为单行图标胶囊、激活项平滑展开为渐变胶囊显示文字（解决 7 个 tab 窄栏拥挤溢出）
- **容器宽度统一** — 任务清单页内容容器与其他页面统一为 `1400px + 24px` 水平内边距标准
- **英语学习页玻璃立体感** — 区块卡片与页头采用 theme.css `.glass-card` 同款玻璃拟态工艺（半透明玻璃底 / backdrop 毛玻璃 / 顶缘高光 / 4 层弥散阴影 / 渐变发光描边）+ 页面环境光，视觉层次与其他页面一致
- 内部机制：todolist / english_learning 页面样式改为「单一连贯样式层」架构（取代 v0.20 的追加覆盖层方式），两份副本（根目录 / chrome_extension）仅保留 CSP 必需差异

### v0.20.0 (2026-09-01)
- **品牌升级** — 产品更名为 **AI Tool Box**，全站可见标题统一更换（主界面/扩展 Popup/Side Panel/全屏页/各子页面标题、manifest 插件名、右键菜单、划词浮窗），代码内部标识符保持不变以确保用户数据兼容
- **主标题字体升级** — 引入 Sora 展示字体（异步加载），标题排版精修（weight 800、正字距、clamp 自适应）
- **Midnight 主题重设计** — 由「暖调近黑紫」重塑为「夜曲 · 深海靛 × 电子蓝」（主色 #6E7BFF），背景分层与光晕层次全面提升
- **工作报告页重构** — 按钮/标题栏配色统一为品牌主色渐变（替代绿色硬渐变），语言栏/汇总区主色化
- **任务清单页重构** — 标题渐变文字、按钮品牌渐变、任务项卡片化 + 双层阴影、进度环发光、空状态精致化、新增响应式断点（窄容器侧栏折行）
- **英语学习页重构** — `--el-*` 体系全面桥接全局主题变量，深色横幅改为主色光晕带 + 渐变标题，整页明暗自适应
- **Side Panel 重设计** — 标题栏加氛围光 + 渐变 logo/标题，页面选择栏改渐变胶囊分段控件并修复窄栏溢出
- 内部机制：主题明暗分组由 `html[data-mode]` 驱动、旧 Catppuccin 主题 ID 自动迁移（见 PROJECT_HANDOFF §3.4/3.6）

### v0.19.7 (2026-08-29)
- 修复英语学习页面学习内容输入区拉长后右侧边界线消失的问题（移除 `.el-input-area` 的 `overflow: hidden`，增加 1px padding 防止滚动条裁切边框）
- 输入区新增 `resize: vertical` 支持垂直拖拽调整高度

### v0.19.5 (2026-08-29)
- **修复**：英语学习页面内部宽度统一与 AI Parse 页面一致（内容容器固定 24px 水平内边距，不再随视口变化）
- **修复**：暗色主题下英语学习页面右侧白色边缘（CSS 变量提升到 html 层级，html/body 背景色正确跟随主题）

### v0.19.4 (2026-08-28)

- 英语学习页面修复：
  - Side Panel 模式下内容宽度与 AI Parse 页面对齐（`.el-container` 增加 `padding: 0 24px`）
  - 修复暗色主题下右侧白色边缘问题（`html, body` 增加 `overflow-x: hidden`）
  - 新增主题化滚动条样式（滚动条颜色跟随主题变量，避免暗色模式下出现白色滚动条）

### v0.19.3 (2026-08-28)

- 英语学习页面优化：
  - 发音语种选择扩展至 30 种语言（与翻译页面一致）
  - 内容容器宽度从 960px 改为 100%，与工作报告页面内容宽度一致
  - 输入区尺寸与 GUI 界面排版同宽
  - 字体增加 Noto Sans 系列（JP/KR/Arabic/Hebrew/Thai/Devanagari/Bengali），兼容全球所有语言
  - 修复暗色主题下页面周边白色边框问题（body 背景色跟随主题）
  - 网页版与 Chrome 插件版同步更新

### v0.19.2 (2026-08-28)
- 修复：Side Panel 英语学习页面四周留白问题（`@media max-width: 480px` 去除 padding，header/section 圆角归零，内容充满整个面板）

### v0.19.1 (2026-08-28)
- **英语学习发音面板恢复语种选择**：新增「选择语种」下拉菜单（English US/UK、中文、日本語、한국어、Français、Deutsch、Español），语音列表按所选语种自动过滤
- 发音语言跟随用户选择，不再硬编码为中英文自动判断

### v0.19.0 (2026-08-28)
- **英语学习页面 UI 全面重构**：深海蓝 (#0F172A) + 琥珀金 (#F59E0B) 专业配色，Inter + Noto Sans SC 字体
- 统一 Lucide 线性图标系统（1.5px 描边，24×24px），替换所有 emoji 图标
- 微渐变 + 多层阴影卡片悬浮感设计，摒弃纯扁平风格
- 严格 8px 栅格间距，模块间距 ≥64px（桌面）/ 40px（移动）
- 支持暗色主题（Catppuccin Frappé/Macchiato/Mocha 自动适配）
- 网页版（index.html iframe）与 Chrome 插件版同步更新
- WCAG 2.1 AA 对比度标准，1024px/375px 响应式布局

### v0.18.0 (2026-08-28)

- **Side Panel 现代极简重设计** — 侧边栏 UI 全面重构，采用「现代、极简、有质感」设计规范
  - 色彩：浅灰白背景 #F8F9FA / 深色 #121212，主色低饱和 #4F46E5（仅核心交互使用）
  - 质感：12px 圆角卡片，微阴影 `0 4px 6px -1px rgba(0,0,0,0.05)`，1px 极细边框
  - 顶部栏毛玻璃效果：`backdrop-filter: blur(12px)`
  - 排版：系统无衬线字体，正文 14px / 行高 1.5，严格 8px 栅格间距
  - 动效：Hover 背景加深 5%，点击 `scale(0.98)`，过渡 `0.2s ease`
  - 暗色模式自动适配（跟随 Catppuccin Frappé / Macchiato / Mocha 主题）
  - 零外部依赖（移除 Google Fonts 加载），复制即可运行
- **配置全页面同步修复** — 修复在弹窗 / 全屏页 / 侧边栏保存 API 配置后，AI 解析 / AI 提示词页面未立即生效的问题
  - `ai-service.js` 的 `initConfigSync` 现在同步写入 `localStorage('translate_config')`，确保 `chat()` 读取到最新配置
  - 所有页面（翻译 / 报告 / 清单 / 英语 / 邮件 / 解析 / 提示词）均在配置保存后立即使用新 API 设置

### v0.17.0 (2026-08-28)

- **新增 AI 解析 / AI 提示词** — 集成 TaskFlow 项目的 AI Parse 与 AI Prompts 功能
  - AI 解析：经典模式（粘贴笔记 → 抽取任务清单）+ 分析模式（需求说明 → 结构化总结，支持邮件识别）
  - AI 提示词：输入粗略需求 → 生成专家级可复制提示词（含假设与使用建议）
  - 网页版 `index.html` 新增两个 Tab（iframe 嵌入）；侧边栏新增「解析」「提示词」Tab；弹窗新增入口按钮
  - 共用大模型 API 配置（Base URL / API Key / Model），配置变动所有页面实时同步

### v0.16.1 (2026-08-28)

- **修复侧边栏无法设置主题** — 侧边栏右下角新增圆形主题切换按钮，可直接在侧边栏内切换 12 款 Catppuccin 主题，并实时同步到各模块与弹窗/全屏页

### v0.16.0 (2026-08-28)

- **新增 Chrome Side Panel 侧边栏** — 基于 Chrome 114+ Side Panel API，将全部 5 个模块（智能翻译 / 工作报告 / 任务清单 / 英语学习 / 邮件总结）收纳进浏览器侧边栏
  - 顶部 Tab 一键切换，模块按需懒加载，打开侧边栏无需加载全部页面
  - 三种打开方式：Popup 新增「侧边栏」按钮、快捷键 `Alt+Shift+L`、右键菜单「在侧边栏打开 AI Tool Box」
  - 侧边栏自带 API 设置面板，与弹窗/全屏页实时同步配置与主题（子页面复用 fullpage/workreport/todolist/english_learning/email_summary）
  - manifest 新增 `side_panel` 配置、`sidePanel` 权限与快捷键命令，声明 `minimum_chrome_version: 114`

### v0.15.0 (2026-08-22)

- **全站视觉重构（Premium UI Refactor）** — 在完全保留网页结构、内容与业务逻辑的前提下，对全部 5 个页面（智能翻译 / 工作报告 / 任务清单 / 英语学习 / 邮件总结）进行高端视觉升级
  - **深邃分层暗黑背景** — 近黑分层渐变 `#0A090D → #161323`，摆脱纯黑或平庸纯色；核心视觉区叠加 Glow Mesh 渐变光晕 + 微弱噪点纹理
  - **玻璃拟态升级** — 卡片改为半透明底 `rgba(255,255,255,0.03~0.04)` + 1px 高光边框 + `backdrop-blur(30px) saturate(1.6)`，顶缘柔和高光反射
  - **字体与排版重塑** — 引入 Google Fonts：标题用 Syne / Plus Jakarta Sans，正文用 Inter；标题渐变文字、增大标题/正文字号对比、微调字距与行高增加呼吸感
  - **动效与交互质感** — 修复 `--transition` 缺失问题，全站统一 300ms `ease-out` 微交互；按钮/卡片悬停轻上浮（-2~-4px）+ 边缘发光 + 外阴影加深
  - **细节去“廉价感”** — 多层叠加柔和弥散阴影（Soft Ambient Shadows）、统一图标风格与间距对齐
  - **响应式保留** — 移动端 Tab 导航自适应换行折叠；浅色 latte 主题单独优雅轻玻璃处理，无失读
- **暗色主题去眩光（De-glare）** — 针对用户反馈，降低暗色主题下按键/卡片过亮反光：主按钮叠加暗纱压低泛白渐变、去除白色顶部高光、悬停移除 brightness 增亮仅保留轻微饱和度、光泽扫过带减淡、卡片顶缘高光收敛

### v0.14.0 (2026-08-22)

- **主题系统重建为 Catppuccin 专属（v2）** — 移除经典 6 主题，全量替换为 12 款 Catppuccin 官方配色主题，默认摩卡蓝
  - **拿铁 Latte（浅色）**：蓝 #1e66f5 / 紫 #8839ef / 粉 #ea76cb
  - **冰沙 Frappé（深灰）**：蓝 #8caaee / 紫 #ca9ee6 / 绿 #a6d189
  - **玛奇朵 Macchiato（深蓝）**：蓝 #8aadf4 / 紫 #c6a0f6 / 青 #8bd5ca
  - **摩卡 Mocha（暗夜）**：蓝 #89b4fa / 紫 #cba6f7 / 绿 #a6e3a1
  - 每个主题独立色彩世界：base/mantle/crust 分层背景、subtext/overlay 文字阶梯、sky/mauve/teal/peach 冷暖对撞副强调色，玻璃/阴影/渐变/alpha 层全部官方色板派生，星芒/光球/噪点强度按浅深自动适配
- **质感增强 v2** — 全部 12 款主题视觉升级：渐变画布纵深（替代纯色背景）、卡片阴影色相染色（替代纯黑）、5 层多色环境光晕（含副强调色）、三色混彩星空、发丝边框副色段、按钮 hover 渐变流动 + 辉光、标题双层光晕、文字选区主题色、焦点环发光、扫描线纹理开启
- **主题面板四组分区** — Latte/Frappé/Macchiato/Mocha 四组展示，面板高度自适应（可滚动），swatch 色板 12 款
- **主题系统同步** — 网页版与 Chrome 扩展 theme.css/theme.js 同步更新，iframe 子页面与 Popup 全量跟随

### v0.13.0 (2026-08-08)

- **六主题配色推翻重建（色彩世界 v2）** — 每个主题重构为独立色彩世界，告别同质化柔和粉彩
  - 色相染色中性色：背景/文字/阴影全部随主题 hue 偏移，无通用灰
  - 主色加深一档（颜料感），副强调色 accent2 带有意 hue 间距（如陶土×雾岩蓝冷暖对撞）
  - 四色标标题渐变：尾部融入副强调色 hue 过渡，每个主题标题光独一无二
  - 六主色：青瓷#2e9c8b / 玄墨#8b87f0 / 月白#4f63d8 / 陶土#cc6742 / 绯樱#d4698e / 静谧海#4799e2，swatch 色板同步更新
- **生产健壮性加固（harden）** — 全部 AI 调用面（翻译/工作报告/邮件总结/扩展全屏页/Popup）新增友好错误诊断：401/403（Key 无效）、404（地址/模型错误）、429（限流/余额）、5xx、CORS/断网均给出问题定位与恢复路径，不再透传原始报错
- **破坏性操作防护** — 智能翻译页清空历史增加二次确认；模型占位符修正为真实存在的 deepseek-chat
- **质感精修（polish）** — 翻译等待态改 shimmer 骨架屏（不再清空成空白）；空状态提色去斜体；Popup 微小字号 9/10px 提升至 11px；错误文案硬编码色改语义色 var(--red)
- **无障碍与动效克制** — 按钮 :focus-visible 焦点环、prefers-reduced-motion 关闭循环动画、全站按钮统一 :active 按压反馈

### v0.12.0 (2026-08-07)

- **新增邮件总结模块** — 网页版新增第 5 个 Tab，Chrome 扩展 Popup 新增信封图标入口（新标签页打开）
  - AI 按 email-thread-summarizer SKILL 规范总结邮件线程：四段式详细总结（主题与背景/时间线表格/技术要点/风险与注意点）+ 按责任方分解的 To Do List（我方/对方/联合验证，P0/P1/P2 优先级）
  - 输入方式：手动粘贴邮件线程，或上传本地文件（.txt/.md/.eml/.log/.pdf 等）
  - 总结输出语言可选 30 种全球语言
  - 结果支持复制、HTML/Markdown 文件下载（完整保留表格/引用/任务列表格式）
  - 总结历史自动保存（上限 30 条），支持查阅、Markdown 编辑修改、删除
- **PDF 邮件文件支持** — 内置 pdf.js 3.11.174 本地解析（网页版与扩展版均支持）
  - 文件大小上限 200MB，读取进度实时提示
  - 超大文件自动处理：提取文本达 12 万字符预算或 500 页上限自动终止并标注，逐页释放内存
  - 扫描件/图片型 PDF 自动识别并提示需 OCR
- **超长内容自动处理** — 内容超过 6 万字符时自动保留首 60% + 尾 40%，中间省略并明确标注，编辑器仍保留全文，无需手动拆分
- **翻译历史增强** — 智能翻译页历史记录同时展示原文与译文，点击回填时同步恢复译文（网页版 + 扩展全屏页）

### v0.11.0 (2026-08-07)

- **多主题系统全面升级** — 新增 6 主题一键切换（海洋/清新/暗黑/浅色/暖橙/樱花），右下角悬浮按钮切换，iframe 子页面自动同步父页主题
- **视觉风格重塑：鲜亮清爽 + 质感** — 中高饱和鲜亮配色，玻璃拟态卡片（半透明 + backdrop-blur + 顶部光泽）、SVG 噪点背景、三层径向环境光、多层景深阴影、发丝渐变边框、标题渐变辉光
- **扩展与主站外观统一** — chrome_extension 各页面与根目录页面统一圆角 20px、容器宽度、主题质感；popup 升级为噪点背景 + 多层阴影 + 主题渐变按钮
- **工作报告 HTML 导出修复** — AI 总结导出 HTML 改用原始 Markdown 转换（rawText），导出格式与界面渲染完全一致，支持标题/列表/加粗
- **跨环境交互一致性** — Markdown 预览按钮改为「无内联 onclick 即绑定」机制，扩展页面在 chrome-extension:// 与 file:// 下行为一致
- **动效克制化** — 移除常亮霓虹动画（gradientShift/borderGlow），保留 fadeUp/光球浮动等克制动效
- **Popup 形态优化** — 默认最小高度提升、翻译区完整展开，弹窗默认尺寸更宽松

### v0.10.0 (2026-07-14)

- **任务清单 Markdown 支持** — 新增 Markdown 批量导入和导出功能
  - 支持标准 `- [ ]` / `- [x]` checkbox 语法解析
  - 导入时自动识别可选标记：`@日期`、`@时间`、`#priority`
  - 一键导出当前任务列表为 Markdown 格式，复制到剪贴板
  - 自动去重，相同标题+日期的任务不会重复导入
- **Apple 提醒事项一键导入** — 点击「🍎 提醒」即可一键导入提醒事项
  - **URL Scheme 通道**：安装桥接器后，点击按钮直接触发 AppleScript 执行，瞬间创建提醒（macOS 通知确认）
  - **AppleScript 文件备用**：同时下载 `.applescript` 文件，双击可用脚本编辑器运行
  - **一键安装桥接器**：运行 `./install_url_scheme.sh` 注册 `linguaflow-reminders://` 协议
  - 自动逐条创建提醒事项，含截止日期和高/中/低优先级映射
- **任务清单 UI 全面优化** — CSS/HTML 重构，视觉升级
  - CSS 变量分块、语义化注释、统一配色
  - 输入栏加大内边距，日期/时间选择器暗色适配，自定义下拉箭头
  - 工具栏按钮尺寸统一、配色增强（ics 青/Google 蓝/MD 紫/Apple 红）+ hover 发光阴影
  - 任务卡片 hover 微动效、完成状态绿色背景、同步徽章标签化
  - 过滤 pills 优化、设置面板暗色背景、空状态重设计
  - 移除全部 inline style，提取为 CSS 类

### v0.9.0 (2026-07-09)

- **新增英语学习助手** — 网页版与 Chrome 扩展同步新增「英语学习」模块
  - AI 单词学习：调用大模型生成音标、释义、例句、同反义词、记忆技巧
  - 语音发音：集成 Web Speech API，支持多语音选择和语速调节
  - 学习历史：自动保存学习记录，支持单条删除和一键清空
  - 笔记导出：支持 Markdown 和 HTML 格式导出今日学习内容
  - 预设 API 配置：DeepSeek / OpenAI / Ollama / 硅基流动 / 自定义
- **Chrome 扩展 MV3 CSP 兼容** — 英语学习模块 JS 提取为外部文件 `english_learning.js`，解决 MV3 默认 CSP 禁止内联 `<script>` 的问题
  - `english_learning.html` 通过 `<script src="english_learning.js">` 加载
  - `manifest.json` 新增 `host_permissions: ["<all_urls>"]` 支持 API 跨域请求
- **DeepSeek 默认模型更新** — 默认模型从 `deepseek-chat` 更新为 `deepseek-v4-pro`

### v0.8.0 (2026-07-09)

- **新增工作报告模块** — 网页版新增「工作报告」Tab，支持完整的报告生成与管理功能
  - AI 一键总结：调用大模型对工作报告进行智能摘要
  - 历史记录管理：支持保存、删除、清空工作报告记录
  - 按日期筛选：可按月/周/日筛选查看报告
  - 总结历史回顾：支持查看和管理历次 AI 总结
- **新增任务清单模块** — 网页版新增「任务清单」Tab，提供轻量级任务管理
  - 任务增删改查：支持添加、完成、删除任务
  - 优先级标记：任务可设置不同优先级
  - 进度统计：直观展示任务完成情况
- **页面复用架构** — 工作报告 Tab 通过 iframe 嵌入独立的 `workreport.html` 页面，与 Chrome 扩展共用同一套 HTML/CSS/JS 代码，实现 Web 版与插件功能一致
- **JavaScript 模块化封装** — `workreport.js` 和 `todolist.js` 均采用 IIFE（立即调用函数表达式）封装，避免全局变量冲突
  - 修复 `let config` 在 `index.html` 内联脚本与 `workreport.js` 中重复声明导致的全局变量冲突（`Identifier 'config' has already been declared`）
  - 通过 IIFE 作用域隔离，彻底解决多模块 JS 共存时的变量污染问题
- **正则表达式修复** — 修复 `autoFormatResult` 函数中 `/([^\n])\n(#{1,6}\s)/g` 正则表达式的 `\n` 被展开为字面换行符导致的 JS 语法错误
- **Google Fonts 非阻塞加载** — 优化 Google Fonts 加载策略，避免阻塞页面渲染，解决页面打开缓慢问题
- **UI 优化** — 清理任务清单空状态中 macOS emoji 渲染为大尺寸彩色图标的显示异常

### v0.7.1 (2026-07-07)

- **全屏页面修复** — 修复了 Chrome 扩展全屏模式（fullpage.html）中 API 设置按钮无响应、语言下拉为空的问题
  - 修复 `fullpage.js` 中 `autoFormatResult` 函数的正则表达式损坏（`\n` 被替换为字面换行符，导致 JS 语法错误）
  - 移除全屏页面中所有内联事件处理器（`onclick`/`oninput`），改用 `addEventListener`，符合 Chrome 扩展 CSP 策略
  - 历史记录列表改用事件委托机制，不再依赖内联 `onclick`
  - 全屏页面存储层从 `localStorage` 迁移到 `chrome.storage.local`，与 Popup 共享配置和历史

### v0.7 (2026-06-25)

- **Chrome 扩展全屏模式** — Popup 右上角新增「全屏按钮」，点击后在新标签页打开完整翻译界面（无高度限制）
- **弹窗高度动态适配** — 最大高度改为 `screen.availHeight`，可拖拽到屏幕最底部
- **扩展内资源路径修复** — 使用 `chrome.runtime.getURL()` 正确访问扩展内部 HTML 文件

### v0.6 (2026-06-25)

- **网页版深色科技风 UI** — 网页版全面升级为暗色主题，与 Chrome 插件视觉风格统一
  - 深色卡片替代原玻璃拟态白色背景
  - 霓虹紫/青色渐变配色体系
  - 32px 网格纹理背景 + 旋转光晕动画
  - 输入框、下拉框、按钮等全部组件深色化 + 霓虹发光交互
  - 翻译按钮升级为紫→青渐变 + 双层发光阴影
  - 历史卡片、设置面板、语言栏全部深色适配
- **深度上下文理解翻译** — 所有翻译模块（网页版、Popup、划词翻译、后台服务）升级为 5 步分析工作流
  - Step 1：领域与主题识别（科技/医学/法律/文学/日常/新闻/学术等）
  - Step 2：文体与语气判断（正式/非正式/幽默/严肃/说服/指导等）
  - Step 3：受众与关键概念分析（专业术语、习语、文化引用）
  - Step 4：意图理解（告知/说服/娱乐/指导/警告）
  - Step 5：基于分析结果进行上下文感知翻译，保留作者风格

### v0.5 (2026-06-25)

- **Chrome 扩展深色科技风 UI** — 全新暗色主题，霓虹紫/青色渐变配色，网格纹理背景，圆角弹窗设计
- **AI 科技风格** — Logo 呼吸指示灯、翻译按钮流光边框、Header 扫描光动画等 AI 风格特效
- **自由调整弹窗大小** — 支持拖拽弹窗 8 个方向（边缘 + 角落）自由调整尺寸，尺寸自动保存恢复
- **翻译后台持久化** — 翻译过程中 Popup 失焦关闭不中断，后台 Service Worker 继续执行，重新打开自动恢复翻译结果
- **Chrome 扩展翻译历史** — Popup 新增翻译历史记录区域，支持单条删除和一键清空
- 拖拽高度上限从 600px 提升至 780px

### v0.4 (2026-06-25)

- **上下文智能翻译** — AI 翻译前自动分析文本语境、语气和意图，生成更准确自然的译文
- **原始格式保留** — 完整保留 Markdown、HTML、代码块等原始格式输入
- **自动整理排版** — 翻译后自动清理多余空行、规范化列表缩进、修复标点间距等
- **格式修复** — 自动修复源文本中破损的格式，确保输出整洁美观
- 所有翻译模块（网页版、Popup、划词翻译、后台服务）同步升级

### v0.3 (2026-06-12)

- **翻译历史单条删除** — 鼠标悬停历史记录时显示垃圾桶图标，可单独删除某条记录
- **网页版自动保存草稿** — 输入内容自动缓存到 localStorage，意外关闭标签页后可恢复
- **Chrome 扩展 Popup 状态保持** — 输入内容自动缓存，Popup 关闭后重新打开内容不丢失
- 翻译完成后自动保存结果到草稿
- 清空按钮同时清除草稿缓存

### v0.2 (2026-06-12)

- 新增 **Chrome 浏览器扩展**，支持划词翻译
- 划词翻译：选中网页文字自动弹出翻译图标，点击显示翻译浮窗
- 右键菜单翻译：选中文字后右键即可翻译
- Popup 翻译面板：点击工具栏图标快速翻译
- 划词翻译开关：可在设置中启用/关闭
- 语言偏好自动记忆

### v0.1 (2026-06-11)

- 初始版本发布
- 支持 30+ 语言互译
- 玻璃拟态 UI 设计，动态星空背景
- 打字机效果输出翻译结果
- 翻译历史记录（最多 20 条）
- 响应式布局，支持移动端

## 📄 许可证

MIT License
