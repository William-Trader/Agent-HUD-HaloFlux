# 更新日志（CHANGELOG）

当前版本：**v1.0.0**（2026-12-07）
基座项目：<https://github.com/ACyCar1o/dsh-hud-haloflux>
本仓库：<https://github.com/William-Trader/Agent-HUD-HaloFlux>

> 版本号以仓库根目录 [`VERSION`](VERSION) 为准。
> 升级方式：`git pull` 后重启后台（`dsh-hud\stack.ps1`），或直接覆盖解压 `DSH-HUD-portable.zip`。

---

## v1.0.0 — 首个正式发布（2026-12-07）

**渲染层重做（五套风格全部按同一规格重写）**

- 统一活动模型：每个 agent 是一个**独立** cluster，**agent 之间零连线**；唯一允许的连线是「agent → 它自己的任务与工具调用」。
- 删除所有装饰性假动画：喷流、闪光、涟漪、放电只由「正在执行的工具」或「4.5 秒内到达的真实调用」触发；空闲时画面安静。
- 全部风格加入真实景深：透视投影 + 场景旋转 + 深度雾 + 画家算法排序；标签按画布宽度缩放（`LBL` 1.0–1.7）。
- 加入安全区裁剪：任何 cluster 都不会被画布边缘切掉，也不会压到右侧智能体列表。
- **星云 NEBULA** 重做为真星云：分层发射气体、尘埃带、电离前沿、带衍射十字的恒星核、云内原恒星（＝真实调用）与双极喷流；布局由 3D 球壳改为**双排错位点阵**，彻底消除云团互相穿插与画面空洞。
- **神经 SYNAPSE** 重做为「一个 agent 一个神经元」：胞体（球面着色）、树突冠（锥形两级分支）、髓鞘轴突（近大远小）、末梢突触小泡＝该 agent 的真实调用；**删除了原先跨 agent 的纤维网**。
- **星轨 ORBIT** 改为「每个 agent 一个独立恒星系」：卫星＝真实调用（大小∝耗时），失败调用带红环，负载以环规显示；标签上下错位避免重叠。
- **瀑布 CASCADE** 加透视地面、通道出水口、下落拖影、水池与水面线；任务卡不再压住通道名。
- **极光 AURORA** 加分层景深（远暗近亮）、竖向帘幕条纹、地平线暗面，标签统一加暗底 scrim。
- 每个 agent 增加**负载环规**，让「亮度/大小」可被读成数据而不是装饰。

**可调性**

- 每个风格 3 套预设 + 4–5 项专属参数；另有 6 项全风格通用后期参数（辉光/暗角/颗粒/扫描线/读数暗底/镜头漂移）。
- 设置面板新增「风格预设 / 风格参数 / 后期」三个分区，切换风格自动换参数组；全部即时生效并持久化。
- 设置面板层级提到 `z-index:900`（按钮 901），不再被播放器/外部 AI/用量面板挡住点不到。

**清晰度与性能**

- 不再用降分辨率换帧率：canvas 按原生 dpr 渲染，档位只封顶（电影 3.0 / 标准 2.0 / 省电 1.5），`M_QP` 只削减粒子与细节。
- 后期缓冲按需分配：暗角/颗粒/扫描线全关时不再创建那两张全屏 canvas（旧版本每次改尺寸都白建）。
- 静态层缓存键补上主色与风格参数，修掉「改了参数画面不变」的缓存陈旧问题。
- 画质档位改为四档，新增 `自动 · 按机器适配`（按 `hardwareConcurrency` 与 `deviceMemory` 判定）。

**状态真实性**

- 探针新增「日志静默即空闲」规则（8 秒）：修复 Kimi Code 等 agent 在等待输入时长期显示「思考中」的问题；Codex / Claude / Copilot / Grok / ZCode / Pi 同步生效。

**文档**

- README 中英双语全量重写：六风格数据映射表、三条数据规则、预设与参数表、清晰度与性能、状态判定规则。
- `docs/DEPLOY-AGENT.md`：预装壁纸宿主、首次全量识别本机 9 个 agent、按分辨率/DPI/屏数调布局、四轮调优验收。
- 许可与署名沿用基座项目，未作变更。

---

## v0.1 — 转发整理首发（2026-12-07）

- 基于 **dsh-hud-haloflux**（竹子Away / ACyCar1o）与视觉原作 **HALOFLUX**（Ryder191）整理转发，非原创。
- 版本号重置为 `0.1`；未经明确要求不递增版本。
- 补充「来源与鸣谢」：README 中英双语 + `NOTICE.md` 新增来源章节；许可完全沿用原项目（`dsh-hud/` MIT，`haloflux/` PolyForm NC 1.0.0）。
- **渲染同步至 2.1.2**：6 种显示风格共用同一套真实活动模型（`workers` / `calls` / `load` / 最近调用）；新增分级光照底与离屏后期管线（bloom、暗角、扫描线、颗粒）；新增自适应画质 `M_QP` 与三档性能档位。
- **README 重写**：新增「显示风格（6 种）」「画面质感与性能」两节，附 5 张实拍风格图 `docs/screenshots/modes/`。
- **新增 `docs/DEPLOY-AGENT.md`**：写给「另一个 agent」的首次部署契约——预装壁纸宿主、首次全量识别本机 9 个 agent、按分辨率/DPI/屏数调布局、四轮调优验收（冒烟→数据→布局→稳态）、故障矩阵与执行约定。
- 以下为基座项目历史版本（保留原样，便于追溯）。

---

## v1.30.6 — 工程化：CI / EditorConfig / GitHub 模板（2026-11-18）

**新增**
- `.github/workflows/ci.yml`：在 `windows-latest` 上跑四类检查 —— 所有 `.mjs` 的 `node --check`、
  所有 `.ps1` 的 PowerShell Parser、`.ps1` 的 UTF-8 BOM 校验、JSON 合法性 + 壁纸工程元数据。
  本次 `install.ps1` 残留代码这类问题以后会被 CI 直接拦下。
- `.editorconfig`：`*.ps1` 固定 `utf-8-bom` + CRLF（PowerShell 5.1 中文不乱码），`*.cmd` 固定 CRLF。
- `.github/ISSUE_TEMPLATE/`（bug 反馈表单 + 配置）、`.github/pull_request_template.md`、`SECURITY.md`。
- README（中/英）顶部加 Version / Node / License / Platform 徽章。

**调整**
- 关闭空的 GitHub Wiki（内容统一放 README / INSTALL / CHANGELOG）。

## v1.30.5 — INSTALL 文档重写与校正（2026-11-18）

**INSTALL.md（整体重写）**
- 结构改为 4 步安装流程：装 Node → 解压 → 一键安装 → 接壁纸；补充成功输出样例、7 项自检样例。
- 修正事实错误：
  - 卸载命令不再使用不存在的 `stack.ps1 -Stop`，改为「删自启 → 停守护 → 停 node → 删目录」的可执行步骤（含防误杀）。
  - 后台启动链统一为 `vbs → start.ps1 → conhost --headless → daemon.ps1 → node`。
  - 卡顿调参改为当前真实值：`devicePixelRatio 0.95`、`LOAD 0.45`、`quality ≤ 0.6`、帧节奏 `20 + 40·(1-AC)^1.6`。
  - Node 要求改为 22 LTS 或更新（Node 20 缺 `node:sqlite`，部分卡片标题会降级）。
  - `install.ps1` 实际只做 4 件事，明确「不自动装 Lively、不自动选屏」。
- 补全隐私清单：新增 `~/.codex`、`~/.workbuddy`、`~/.claude` 与 Lively 布局数据；明确不读凭据。
- 新增「许可」章节（HALOFLUX 非商业 / 脚本 MIT / Lively GPL-3.0）。
- 其他：Lively 工程导入改为推荐方式、`type` 改 `Get-Content`、排障合并为「3 个高频问题 + 全量表」、补充 Lively 壁纸条目删除说明。

**修复**
- `dsh-hud/install.ps1` 删除第 58–60 行的旧版残留代码。该代码会让脚本在服务已启动后抛出
  `-ArgumentList 不是可识别的命令` 并以退出码 1 中断，导致「服务已启动」和 Lively 配置提示都不打印，
  用户误以为安装失败。已实测：修复后退出码 0，输出完整。

**README**
- 修正 `install.ps1` 的过时描述（它不做自动选屏）。

## v1.30.4 — 截图脚本自动化（2026-11-13）

- `dsh-hud/docs-shots.mjs` 重写：
  - 截图期间自动向 `http://127.0.0.1:7788/hook` 发送 `PreToolUse` 事件，**自动制造标题卡活动**，
    保证 overview / panels / ring / GIF 里始终有卡片，不必手动去点 Codex。
  - 一次运行直接产出 `overview-3.png`、`panels-3.png`、`ring-3.png`（CDP clip 裁切，不再手工裁剪）与 GIF 帧目录。
  - 支持 `CDP_PORT` / `HUD_URL` 环境变量覆盖端口与服务地址；失败时自动停止定时器。
- 用新脚本重拍了全部截图与 GIF（含多平台标题卡、模型名与连线）。

## v1.30.3 — 文档专业化与截图/GIF 更新（2026-11-13）

**文档**
- 「相关项目」重写为两张表：**运行时依赖（直接使用）**与**设计参考（未复用其代码）**，逐项标注许可与用途，
  并明确「除运行时依赖外，本项目不包含其他项目代码」。中英文同步。

**截图与动图**
- `docs/screenshots/` 全部重拍（`-3` 后缀，避免 GitHub 图片缓存）：整体画面、底部面板、光环特写、播放器、演示 GIF。
- 新截图包含：多平台标题卡（模型名 + 当前会话、跟随光环并有连线）、统一的卡片生命周期（30 分钟淡出 / 40 分钟消失）。

## v1.30.2 — 补全壁纸宿主 Lively 的仓库地址（2026-11-13）

- README（中/英）「相关项目 · 实际用到的」补上 [rocksdanister/lively](https://github.com/rocksdanister/lively)，
  注明许可证 GPL-3.0、用途（壁纸宿主 + `setwp` 挂载/重载、`--system-information` / `--pause-event`）。
- NOTICE 新增「宿主软件」一节，说明 Lively 的许可与依赖关系（未修改其源码）。
- 版本号 1.30.2。

## v1.30.1 — 卡片生命周期与多 AI 联动修正（2026-11-13）

**生命周期（按最终确认的规则统一）**
- 会话开始 / 窗口出现即出现卡片；未对话 **30 分钟**后开始淡出，淡出 **10 分钟**后消失（总 40 分钟）。
- 任何一次对话都会重置计时。所有来源共用 `HF_FADE_START` / `HF_LIFE_MS` 两个常量与同一个淡出函数。
- 服务端会话保留窗口放宽到 45 分钟。

**WorkBuddy**
- 它的窗口没有暴露 UIA 无障碍树（只有 2 个节点），改为读 `~/.workbuddy/workbuddy.db` 的 `sessions` 表，
  获得真实会话标题与模型（卡片显示 `DEEPSEEK V4 1 FLASH / 测试`）。

**ChatGPT**
- 读取窗口 Document 名作为**当前对话标题**（如「干杂活」），不再用 Codex 会话标题顶替。
- 忙碌状态与其它 AI 拆分：WorkBuddy/Codex 活跃不再让 ChatGPT 卡误显示「思考中」并置顶。
- 窗口一出现就挂卡（空闲也显示），不再要求正在思考。

**光环联动**
- 之前光环只响应 DSH 事件 + ChatGPT + Codex Hooks；现在 **任何 agent 活跃都驱动光环**
  （WorkBuddy / Codex / Claude），活跃期间每 700ms 打拍子，由闲转忙补三拍。

## v1.30.0 — 多平台标题卡（跟随光环 · 连线 · 统一生命周期）（2026-11-13）

**卡片**
- 卡片改为「跟随光环」：位置由相机的光环投影逐帧计算，不再是固定坐标，镜头漂移时同步移动。
- 新增「圆点 + 连线」：光环边缘的圆点用一条细线连到卡片左边缘，跟随卡片走。
- 层叠方向改为向下右（下移 64px / 右移 34px / 逐层缩小），最多 3 张，最近活跃的在最前。
- 标题改为**模型名**（如 `DEEPSEEK FLASH`、`GPT 6 1 SOL`），正文为当前会话/对话标题。
- 全部文字白色/灰白，取消了彩色字与身份色。
- **统一生命周期**：最近 10 分钟内有活动就存在；60 秒后开始淡出，10 分钟归零消失。
- GPT 卡片去重（同模型只留一张），并使用 ChatGPT 窗口的**真实当前对话名**（UIA 读取）。

**数据**
- `/state` 与 SSE 推送补上 `codexThread`（当前会话标题 + 模型），页面不再回退到旧的命名线程。
- Codex 探针：从 rollout 读取模型，从 `session_index` / `state_5` 读取当前线程标题。
- ChatGPT 探针：读取窗口 Document 名称作为当前对话标题（如「干杂活」）。
- 余额改为**估算值**：官方快照 − 快照之后的消费，不再一直显示快照数字。
- 新增页面帧率上报（`/stats` 的 `pageFps`）与页面版本标记（`pageVer`）。

## v1.29.1 — 标题卡堆叠视觉打磨（2026-11-13）

- 卡片底色改为近乎不透明（.97），不再透出后层文字。
- 后层卡片只露一条「来源标签」，像一副牌；只有最前面那张显示完整标题与状态，信息更干净。
- 层间距 24→26px、缩放 0.93→0.92，纵深更明显。

## v1.29.0 — 多平台标题卡堆叠（2026-11-13）

**新增**
- 右上角新增「多卡堆叠」：每个活跃来源一张浮动标题卡
  （DSH 会话 / Codex / WorkBuddy / Claude Code / ChatGPT / Codex Hook 事件）。
- **谁最近操作谁浮最前**（全亮原尺寸）；其余按活跃度逐层缩小、上移、压暗，形成纵深，
  最多同时显示 3 张。
- 卡片身份色与「其他 AI」面板一致；标题过长自动省略；路径经过脱敏。
- 替换原来画布上的单行 callout（已隐藏），信息更集中但不挡光环。

**工程**
- 卡片用 DOM 节点复用 + CSS transform 过渡，重排时平滑滑动，不再整块重绘。
- 新增页面尺寸上报（`/stats` 的 `pageW/pageH/pageDpr`），便于排查缩放与裁切问题。

## v1.28.1 — 修复 Codex hooks.json 的 BOM 解析错误（2026-11-13）

- PowerShell 5.1 的 `Set-Content -Encoding UTF8` 会写入 BOM，Codex（Rust）解析 hooks.json 时
  报 `expected value at line 1 column 1`。
- 安装脚本改为 **UTF-8 无 BOM** 写入；已修正本机现有 `hooks.json`，并用严格解析器验证通过。
- 事件结构：`hooks -> <Event> -> [ { hooks: [ { type: command, command, async, timeout } ] } ]`。

## v1.28.0 — Codex Hooks 接入（2026-11-13）

**新增**
- `dsh-hud/codex-hook.mjs`：Codex Hook 转发器，读 stdin 事件 → `POST /hook`，1 秒内退出。
- `server.mjs`：新增 `POST /hook`，把事件写进 `/state` 的 `hook` / `hookLog` / `hookBusyUntil`。
- `bridge.js`：收到 `PreToolUse` 立即打光束；`Stop / Interrupt / UserPromptSubmit` 双脉冲；
  事件后 3–5 秒内保持活跃地板，不再依赖 500ms 轮询。
- `install-codex-hooks.ps1`：把 8 个事件注册进 `~/.codex/hooks.json`（自动备份、可 `-Uninstall`）。

**支持事件**
`UserPromptSubmit · PreModelRequest · PostModelRequest · PreToolUse · PostToolUse · PermissionRequest · Stop · Interrupt`

**验证**
本机 Codex CLI `0.167.0-alpha.4.1`，`hooks` 特性为 stable/true；`/hook` 模拟事件已能更新
`/state`，壁纸页已加载新桥。

## v1.27.0 — 文档、权益与发布记录整理（2026-11-13）

**文档**
- README（中/英）：作者与致谢、许可与权益表格、后台运行与自愈、相关项目（区分「实际使用」与「思路参考」）。
- INSTALL：安装步骤按当前无窗口守护架构更新，新增「后台结构与自愈」。
- `dsh-hud/README.md`：改为当前架构说明（服务 / 桥 / 探针 / 守护）。

**权益**
- `LICENSE` 与上游 HALOFLUX 逐字节一致（PolyForm Noncommercial 1.0.0 + Required Notice）。
- `NOTICE.md` 补全：商业用途明列项、壁纸平台转发 4 条要求、社交平台分享署名要求、音乐 CC0、历史版本说明。
- 项目元数据：Lively 与 Wallpaper Engine 工程均写入原作署名与来源链接；作者信息更新为 竹子Away（ACyCar1o）。

**截图**
- `docs/screenshots/` 全部重拍：整体画面、底部面板（含「其他 AI」与 CPU/GPU/内存状态行）、光环特写、播放器面板、演示 GIF。

**整理**
- 1.26.x 的文档补丁合并进本版本记录，发布历史按功能里程碑重新组织。

---

## v1.25–1.26 — 静默后台与仓库同步（2026-11-13）

- 后台改为**无窗口架构**：开机启动项 → `conhost --headless` → `daemon.ps1`（单实例、node 掉线自动拉起、Lively 掉线自动重开）。
- `start.ps1` 改为一次性设置（选屏 / 解锁监听 / 确保守护在跑），不再常驻。
- 新增 `stack.ps1`：清理重复实例、重启后台、自愈测试。
- 移除 VBS 守护方案与临时维护脚本，仓库只保留当前有效文件。
- 所有 PowerShell 脚本统一 UTF-8 BOM；开机启动项改为 ASCII，避免解析问题。

## v1.21 — 与 DSH 进程管理的兼容（2026-11-10）

- 说明并规避 DSH 的 Job 机制：常驻进程不从 DSH 命令内启动，改由开机启动项托管。
- 恢复脚本与安装脚本改为不阻塞调用方，避免命令挂起。

## v1.20 — ChatGPT 状态判定修正（2026-11-09）

- 只以「进行中」状态词判定忙碌，忽略历史耗时文字（如「思考了 16s」）。
- DSH 空闲时，「现在任务」可显示 ChatGPT 的实时状态。

## v1.19 — WorkBuddy 接入（2026-11-09）

- 读取 `~/.workbuddy/projects/*/*.jsonl` 事件流判定思考 / 工具 / 输出状态。
- 保留 OCR 探针作为无日志时的备用方案。

## v1.17–1.18 — 多 Agent 面板（2026-11-09）

- 底部新增「其他 AI」面板：Codex / WorkBuddy / Claude Code / ChatGPT 的身份色与状态。
- Codex 与 ChatGPT 同源去重；DSH 空闲时「现在任务」显示最活跃的外部 AI。

## v1.16 — 视觉精简（2026-11-09）

- 移除叠加相位环与音频心跳，画面回归纯光环。

## v1.15 — 状态与宿主数据（2026-11-09）

- 相位环（思考 / 工具 / 流式 / 等待）与 Lively 系统状态行、暂停休眠。
- 壁纸工程启用 `--system-information` 与 `--pause-event`。

## v1.14 — 恢复策略与隐私（2026-11-09）

- 取消自动 `reload`，改为每小时最多一次干净重启；新增 `recover-wallpaper.cmd` 手动恢复。
- 面板路径脱敏（只显示末两段）；60 秒无数据自动休眠。

## v1.13 — ChatGPT 思考状态（2026-11-09）

- 识别「思考中 / 正在思考 / 生成中 / 处理中」等状态词，思考阶段即联动光环。

## v1.12 — 页面缓存导致的假死（2026-11-09）

- 壁纸包装页每次加载强制新 URL，避免 WebView 命中旧页面导致画面定格。
- 增加页面状态上报（`pageHidden` / `pageErr` / `pageDbgAt`）便于排查。

## v1.11 — 锁屏 / 解锁与进程回收（2026-11-09）

- 新增解锁自动重载与孤儿 WebView 清理；页面切回前台若数据陈旧则自动重载。

## v1.10 — WebView 进程回收（2026-11-05）

- 看门狗加入退避：重载失败进入冷却，避免进程与显存累积。

## v1.8–v1.9 — 后台自愈（2026-11-05）

- 数据服务守护：崩溃自动重启，输出写入 `server.log`。
- 页面掉线 / 假死时自动恢复。

## v1.7 — 构图与运镜（2026-11-04）

- 画面整体左移，右侧留出更多光束空间；镜头加缓慢浮动与呼吸缩放。

## v1.6 — ChatGPT 代理模式（2026-11-04）

- 识别「操作电脑」代理模式，执行期间保持光环联动；清理旧文件。

## v1.5 — 过渡动画（2026-11-03）

- 活动度改为攻击 / 释放包络；帧率预算与参数平滑连续化；待命 14 fps。

## v1.4 — 布局与字体规范（2026-11-02）

- 底部面板两行布局；统一字号 / 字重层级；图表文字改为 DOM 渲染。
- 隐藏画面版权行与状态副标题（署名保留在文档中）。

## v1.3 — 可读性（2026-11-01）

- canvas 固定超采样、文字基线修正、字体栈统一；图表标签与柱状不再重叠。

## v1.1–v1.2 — 自动选屏与文档（2026-10-31）

- 自动选择 iPad（spacedesk）优先，否则主屏；插拔显示器无需手动设置。
- 新增安装脚本、迁移文档、演示 GIF 与英文 README。

## v1.0 — 首版（2026-10-29）

- HALOFLUX 视觉与 DSH 会话数据打通：事件速率 → 转速、工具调用 → 光束、报错 → 闪光。
- 数据服务（零 npm 依赖）、桥接脚本、媒体控制、ChatGPT 探针、底部数据面板。

---

## 已知注意事项

| 情况 | 说明 |
|---|---|
| 虚拟屏 / 高分屏被放大裁切 | 建议将该屏 Windows 缩放设为 100% |
| WebView2 进程数异常增多 | 重启 Lively 可回收；后台守护会在服务掉线时自愈 |
| 多显示器各挂动态壁纸 | 每块屏会增加一组 WebView 进程，显存线性增加 |
| 修改页面文件后 | `Lively.exe setwp --file reload` 重载；页面有自动重连 |
| 中文显示成方块 | 安装 MiSans 字体（缺省回退微软雅黑） |

## 许可

- 视觉：HALOFLUX by Ryder191（RYDER CODE / Ms MAIKEBAIs CAT），PolyForm Noncommercial 1.0.0 — **禁止任何商业用途**
- 二次开发脚本：MIT（见 `LICENSE-MIT`）
- 完整条款见 [NOTICE.md](NOTICE.md) 与 [LICENSE](LICENSE)
