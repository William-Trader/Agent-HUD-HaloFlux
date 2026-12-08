# AGENT TERMINAL — 本机智能体运行显示终端

**中文** | [English](README.en.md)

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-%E2%89%A522-339933)
![License](https://img.shields.io/badge/license-PolyForm%20NC%20%2B%20MIT-lightgrey)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4)

把本机**全部智能体**的真实运行数据画成一张常驻桌面壁纸：DSH 会话、Codex、WorkBuddy、Claude Code、
Kimi Code、GitHub Copilot、Grok Build、ZCode、Pi 进入同一个 worker 池，谁在干活就显示谁；
工具调用、耗时、成功失败、事件速率全部来自真实日志，**没有任何装饰性假动画**。

视觉基座是 [HALOFLUX](https://github.com/Ryder191/haloflux)（单文件 Canvas 科幻可视化），
最终作为 [Lively Wallpaper](https://github.com/rocksdanister/lively) 的桌面壁纸常驻。

> ⚠️ HALOFLUX 采用 **PolyForm Noncommercial** 许可：**仅限个人非商业使用**，详见 [NOTICE.md](NOTICE.md)。
> 完整版权信息见 `NOTICE.md` / `LICENSE` / `LICENSE-MIT`。

> **来源与鸣谢**：本仓库基于 **[dsh-hud-haloflux](https://github.com/ACyCar1o/dsh-hud-haloflux)**（作者 **竹子Away / ACyCar1o**）与视觉原作 **[HALOFLUX](https://github.com/Ryder191/haloflux)**（作者 **Ryder191**）整理并二次开发。
> 许可沿用原项目、未作任何变更：`dsh-hud/` 为 MIT（`LICENSE-MIT`），`haloflux/` 为 PolyForm Noncommercial 1.0.0（`LICENSE`）；原项目署名与 `NOTICE.md` 完整保留。

![星云 NEBULA](docs/screenshots/modes/cloud.png)

*星云 NEBULA：每个 agent 是一团独立的发射星云，云内亮点是它自己的真实工具调用。*

---

## 一、九风格一览

| 风格 | 隐喻 | 真实数据映射 |
|---|---|---|
| **流式 FLOW**（默认） | 基座原作的光环数据流 | 事件速率 → 转速；每次工具调用 → 一次光束爆发；报错 → 闪光变密 |
| **星云 NEBULA** | 发射星云 + 尘埃带 + 恒星核 | 每个 agent 一团云；云内原恒星＝它的调用（按真实时间戳螺旋外移）；新调用 → 双极喷流 + 冲击波 |
| **星轨 ORBIT** | 各自独立的恒星系 | 每个 agent 一颗恒星，它的调用是绕自己恒星运行的卫星（大小∝真实耗时）；失败调用带红环 |
| **神经 SYNAPSE** | 单个神经元（胞体/树突/轴突/末梢） | 每个 agent 一个**独立**神经元；轴突末梢的突触小泡＝它的调用；放电只由「正在执行的工具」与「4.5 秒内的真实调用」触发；会话神经元按真实轮次画「逐轮缔结环」 |
| **瀑布 CASCADE** | 向消失点收窄的三维透视车道 | 每个 agent 一条透视车道（近宽远窄、双侧导轨）；水滴沿车道下落并在近处放大＝调用；末端落点水池与涟漪由该调用的真实 age 驱动；中心「音阶」阶梯由远及近、按真实事件速率行进 |
| **极光 AURORA** | 分层极光幕 + 地平线 | 每个 agent 一条光带（厚度/振幅∝真实 load）；光结＝它的调用；新调用 → 整条光带闪一次 |
| **相位环 PHASE** | 状态语义光环（参考 Ke-wood / Michael-ZAG） | 中心环的**运动签名**编码当前 agent 真实状态：思考＝缓慢呼吸弧 · 流式＝短弧顺时针跑 · 调工具＝快速虚线扫 · 等待＝不画；agent 绕环节点，失败调用打红钉 |
| **上下文弧 ARC** | 上下文/词元的放射条形图（参考 Michael-ZAG） | 每个 agent 一圈同心弧，扫过角度＝它今日真实 token 占比；中心显示今日总 token / 费用 / 次数（取自 `/usage`） |
| **进度环 PLAN** | 规划进度环（参考 caihao373-star/agent-halo） | 外环填充＝真实累计步数进度，每 agent 的辐条数＝其真实轮次；中心显示总步 / 轮 |

| | |
|---|---|
| ![星轨 ORBIT](docs/screenshots/modes/orbital.png) | ![神经 SYNAPSE](docs/screenshots/modes/grid.png) |
| **星轨 ORBIT** | **神经 SYNAPSE** |
| ![瀑布 CASCADE](docs/screenshots/modes/dash.png) | ![极光 AURORA](docs/screenshots/modes/aurora.png) |
| **瀑布 CASCADE** | **极光 AURORA** |
| ![相位环 PHASE](docs/screenshots/modes/phase.png) | ![上下文弧 ARC](docs/screenshots/modes/arc.png) |
| **相位环 PHASE** | **上下文弧 ARC** |
| ![进度环 PLAN](docs/screenshots/modes/plan.png) | |
| **进度环 PLAN** | |

> 上面这些风格截图用**示例数据**渲染，用于展示布局与风格；真实运行时显示的是你本机 agent 与它们的真实调用。

### 三条不可违背的数据规则

1. **agent 之间没有连线。** 任何风格里都不会出现「A 连到 B」的线、轨道或场；每个 agent 是自成一体的云 / 星系 / 神经元 / 通道 / 光带。
2. **只画真实存在的逻辑关系。** 唯一的连线是「agent → 它自己的任务与工具调用」；标签上的工具名与耗时直接来自日志。
3. **不用定时器假装在干活。** 空闲时画面就是安静的（只剩余辉衰减）；只有真实调用到达才会触发喷流、闪光、涟漪、放电。

---

### 每个风格有自己的任务读数（不是同一个框）

| 风格 | 读数形态 | 加载 / 进度怎么表现 |
|---|---|---|
| 星云 NEBULA | 左下**星表拨盘** + 玻璃读数牌 | 外环＝真实事件速率；内环＝当前工具已耗时的扫描弧；盘上刻度＝每一次真实调用（失败为红） |
| 星轨 ORBIT | **轨道仪**（三层同心弧）+ 引线接玻璃读数牌 | 三层弧分别是 STEP / 已耗时 / 速率；一颗彗星沿外环扫过；焦点系统带「当前焦点」标记 |
| 神经 SYNAPSE | 读数牌**挂在正在执行任务的那个神经元上** | 轴突引线上有随真实速率移动的脉冲；牌内 Raster 柱高＝每次调用的真实耗时 |
| 瀑布 CASCADE | 左侧**竖直水尺** + 随水位浮动的标签 | 水位＝当前工具已耗时（45 s 满量程）；尺上刻度＝真实调用，长度＝耗时 |
| 极光 AURORA | 顶部**幕帘条** | 幕宽＝进度；竖向条纹的流动速度＝真实事件速率 |

计时不是装饰：`已耗时` 从该工具真实出现的那一刻开始本地计时，工具结束即归零。

### 激活性与配色（六个风格全部打通）

- **激活性**：未运行 / 长期空闲的 agent 自动去饱和成灰色（`actCol`），活跃的高亮发光——一眼看出谁在干活
- **配色三模式**：`类别色`（按工具类型着色，信息量最大）/ `身份色`（每个 agent 用自己的颜色）/ `统一主色`（全部跟随上面的主色拾取器）
- 主色拾取器对**所有风格**生效（含背景缓存键），不存在"只在流式里有用"的旋钮

### 背景与面板统一（可自定义）

设置面板新增「背景 / BACKGROUND」分区，让整幅画面与底部信息面板成为同一个色彩世界：

| 项 | 选项 | 作用 |
|---|---|---|
| 背景模式 | 墨蓝 / **跟随主色** / 轻染 / 深邃 | 整幅场景底色；「跟随主色」时背景随主色一起染色 |
| 背景浓度 | 0–1 滑杆 | 背景染色的强度 |
| 面板风格 | 玻璃 / 实色 / 描线 | 底部 DOM 面板的质感，与上方画面统一 |

- 主色一旦改变，**场景背景 + 底部面板 + 六个风格**一起跟随（`applyTheme()` 在开机、面板构建、切换风格时都会应用）
- 底部面板不再是与画面割裂的纯黑块：同色系描边、顶部主色细线、可选毛玻璃
- 背景模式/浓度改变会重建缓存的场景层，改完即时生效

> 每个风格的中间读数各不相同（见第一节表格）。其中瀑布的 agent 名称是立在通道顶端、
> 随远近缩放并向消失点倾斜的**三维标牌**，通道整体右移，为左侧水尺与读数牌留出独立区域。

### 多 agent 并发已验证

6 种场景 × 5 个风格共 30 组组合全部通过：并发（5 会话 + 8 agent + 45 条调用）、单会话、零数据、全部未运行、
异常字段（null 名称 / 负耗时 / 未来时间戳 / 120 字超长标题）、高频调用（24 条 / 3 秒）。
判据：无渲染异常、画布非空、每个风格的读数区都有实际像素。



## 二、每个风格都能单独调

设置面板（右上角「设置」）里，**风格预设**与**风格参数**只作用于当前风格，切风格自动换一套：

| 风格 | 预设 | 可调项 |
|---|---|---|
| 流式 FLOW | 素净 / 标准 / 浓郁 | 光束强度、环带速度、雾与粒子、跑灯密度 |
| 星云 NEBULA | 稀薄星云 / 标准 / 深空浓云 | 云团尺度、原恒星寿命、尘带浓度、云团流动 |
| 星轨 ORBIT | 紧凑仪表 / 标准 / 宏大星系 | 系统尺度、轨道倾角、彗尾长度、卫星数量、公转速度 |
| 神经 SYNAPSE | 静息网络 / 标准 / 高频放电 | 树突数量、传导速度、髓鞘节段、放电强度 |
| 瀑布 CASCADE | 细流 / 标准 / 暴雨 | 通道数（3–9）、水滴密度、落地涟漪、通道宽度 |
| 极光 AURORA | 薄纱 / 标准 / 极光风暴 | 光带数量（3–8）、光带厚度、摆动振幅、光结密度、流速 |

**后期 / POST**（全风格通用）：辉光溢出、暗角、胶片颗粒、扫描线、读数暗底、镜头漂移。
默认值＝当前出厂观感（辉光 0.12、暗底 0.9、漂移 1，暗角/颗粒/扫描线为 0），想要「电影胶片感」把后三项拉起来即可。

所有参数即时生效、写进 `localStorage`，「恢复默认观感」一键回到出厂值。

> 设置面板层级为 `z-index:900`（按钮 901），**永远浮在播放器、外部 AI、用量面板之上**，不会再被别的图层挡住点不到。

---

## 三、清晰度与性能

清晰度按「和流式同规格」要求处理：

- **不降分辨率换帧率**：canvas 按设备原生 dpr 渲染，档位只封顶到 电影 3.0 / 标准 2.0 / 省电 1.5；掉帧时自适应画质 `M_QP` 只削减粒子与细节数量，**不糊文字**
- **文字按画布宽度缩放**（`LBL`，1.0–1.7）：4K 壁纸上的 agent 名、工具名、耗时和 1080p 一样锐利
- **浮动标签带暗底 scrim**：标签压在任何光效上都可读
- **静态层缓存**：每个风格的背景离屏渲染后按「模式 + 尺寸 + dpr + 主色 + 风格参数」缓存，改参数才重绘
- **后期只在需要时建缓冲**：暗角/颗粒/扫描线关闭时不分配那两张全屏 canvas

四档画质（设置面板可切，`自动` 按机器判定）：

| 档位 | dpr 上限 | `M_QP` 上限 | 自动判定条件 |
|---|---|---|---|
| 自动 · 按机器适配 | 跟随下面三档 | — | ≥16 线程且 ≥8 GB → 电影；≥8 线程 → 标准；否则省电 |
| 电影 · 高画质 | 3.0 | 1.0 | — |
| 标准 · 平衡 | 2.0 | 0.8 | — |
| 省电 · 低占用 | 1.5 | 0.45 | — |

`M_QP` 每 0.9 秒采样一次帧率：低于 24fps 降 0.18，低于 38fps 降 0.06，高于 52fps 回升 0.08，下限 0.35。

基座项目在本机实测（3840×2160 / i9-14900KF）供对照：

| 场景 | CPU（单核占比） | 内存 |
|---|---|---|
| 数据服务 `server.mjs` | ≈0.3% | 70–110 MB |
| 壁纸 · 待命 | ≈2–4% | ≈0.8–1.1 GB |
| 壁纸 · 工作中 | ≈30–41% | ≈1.1–1.3 GB |

> 内存大头是 Lively / WebView2 的基线，换任何网页壁纸都差不多。

---

## 四、状态是真的，不是猜的

探针只读本机日志，且**日志静默即空闲**：一个真在思考/执行的 agent 会持续写日志，
所以超过 8 秒没有写入就判定为「空闲」，不会再出现「明明在等你输入，画面上却一直显示思考中」。

| 判定 | 条件 |
|---|---|
| 干活 / 思考 / 输出 | 8 秒内日志有写入，且最后事件是对应类型 |
| 空闲 | 8–45 秒无写入，或本轮已结束 |
| 未运行 | 30 分钟内没有任何写入 |
| 未安装 | 数据目录不存在 |

各 agent 的探针路径、首次部署如何把本机 agent 全部识别进来，见 [docs/DEPLOY-AGENT.md](docs/DEPLOY-AGENT.md)。

**全链路一致 + 解析性能**：`collectAgents` 末尾统一校正——一个 agent 只有「显示状态是忙碌态且非未运行」才算 `active`，杜绝「空闲却显示在干活」；`readRecs()` 按 `mtime+size` 缓存日志尾部解析，空闲 agent 不再每轮重读并 `JSON.parse` 数百 KB。

---

## 五、快速开始

```powershell
# 1. 装 Node.js 22+（服务端零第三方依赖）
winget install OpenJS.NodeJS.LTS

# 2. 解压本项目，运行安装脚本（写开机自启 + 启动服务）
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install.ps1

# 3. 装 Lively Wallpaper
winget install --id rocksdanister.LivelyWallpaper

# 4. Lively -> 添加壁纸 -> URL -> http://127.0.0.1:7788/wall
```

详见 [INSTALL.md](INSTALL.md)。

> **换机器、或把部署交给另一个 agent**：见 [docs/DEPLOY-AGENT.md](docs/DEPLOY-AGENT.md) —— 预装壁纸宿主、按机器性能选档、首次全量识别本机 agent、按分辨率/DPI/屏数调布局、四轮验收（冒烟 → 数据 → 布局 → 稳态）、故障矩阵与执行约定。

### Codex Hooks（可选，反应更快）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install-codex-hooks.ps1
```

- 覆盖 `UserPromptSubmit / PreModelRequest / PostModelRequest / PreToolUse / PostToolUse / PermissionRequest / Stop / Interrupt`
- 转发链：Codex Hook → `dsh-hud\codex-hook.mjs`（<1 秒退出）→ `POST /hook` → 壁纸立即打光束
- 只转事件名与工具名，**不读** prompt / 代码 / 工具输入输出

---

## 六、⚠️ 与 DSH 的进程管理冲突（重要）

DSH 在 Windows 上会把**每条命令的整棵进程树**塞进一个 `KILL_ON_JOB_CLOSE` 的 Job：

- 从命令里起的常驻进程（Lively、数据服务、守护脚本）会落进 Job，Job 关闭时被一起杀掉 → **壁纸突然消失**
- 常驻进程不退出 → Job 永远不空 → **那条命令永远不返回**（会话卡住）
- 卡住的命令会让 DSH 自动更新的「任务排空」检查 10 秒超时

所以本项目**不从 DSH 命令里启动常驻进程**：它们由开机启动项拉起，并用 `conhost.exe --headless` 托管（实测零窗口）。
日常恢复壁纸用 `dsh-hud\recover-wallpaper.cmd`；维护后台用 `dsh-hud\stack.ps1`。

```
登录 → %Startup%\dsh-hud-start.vbs（ASCII、无窗口）
        → conhost.exe --headless powershell -File dsh-hud\daemon.ps1
             → 单实例守护（文件锁）
                  ├─ 7788 不在监听 → 隐藏启动 node server.mjs（掉线 3–10 秒内拉起）
                  └─ 启动时调用 fix-wallpaper-screen.ps1 选屏
```

---

## 七、架构

```
~/.dsh/sessions/<ws>/session-*.jsonl.zstd      ~/.codex · ~/.workbuddy · ~/.claude · ~/.kimi-code
        │ 每 500ms 增量解码（多帧 zstd）          ~/.copilot · ~/.grok · ~/.zcode · ~/.pi（只读探针）
        └───────────────────────┬──────────────────────────────┘
                                ▼
                  dsh-hud/server.mjs  (127.0.0.1:7788)
                                │ SSE /stream · JSON /state /usage /media /external /hardware · POST /hook
                                ▼
                  haloflux/lab.html + 运行时注入 bridge.js
                                │ 六风格 canvas（真实数据驱动）+ DOM 面板
                                ▼
                  Lively Wallpaper（WebView2）→ 桌面壁纸
```

| 路径 | 说明 |
|---|---|
| `dsh-hud/server.mjs` | 数据服务：会话增量解码、SSE、媒体/外部 AI/用量/多 Agent 探针 |
| `dsh-hud/bridge.js` | 注入 HALOFLUX 的桥：六风格渲染、活动模型、设置面板、后期管线 |
| `dsh-hud/agents.mjs` | 多 Agent 只读探针（9 个）+ 用量聚合 |
| `dsh-hud/daemon.ps1` / `stack.ps1` / `start.ps1` | 无窗口守护 / 维护自愈 / 一次性设置 |
| `dsh-hud/fix-wallpaper-screen.ps1` | 自动选屏（spacedesk/iPad 优先，否则主屏） |
| `dsh-hud/wall-proj/` | Lively / Wallpaper Engine 壁纸工程 |
| `haloflux/` | HALOFLUX 原始视觉（未改动，运行时注入 bridge） |
| `docs/DEPLOY-AGENT.md` | 交给 agent 执行的首次部署契约 |
| `CHANGELOG.md` | 每个版本改了什么 |

---

## 八、字体与排版规范

全站统一：**JetBrains Mono（数字/英文）→ MiSans → HarmonyOS Sans SC → 微软雅黑**；
风格标题用 **Bahnschrift SemiCondensed**。canvas 内的标签字号统一乘 `LBL`（按画布宽度 1.0–1.7 缩放），
因此 4K 与 1080p 上的可读性一致。

原则：**同一层级只能有一个字号和字重**；正文里的动词/数值统一加粗提白，辅助信息统一压灰；
浮动标签一律带暗底 scrim，不允许直接压在光效上。

---

## 九、隐私

- 只读本机数据：`~/.dsh/sessions`、`~/.dsh/storages/cost-meter`、各 agent 会话目录、系统媒体会话、ChatGPT 桌面版界面（UI Automation）
- 服务只监听 `127.0.0.1`，不向任何服务器上传数据
- **不读取**任何登录凭据、cookie、账号密码
- 面板上的绝对路径只显示末两段（截图可分享）

---

## 十、作者与致谢

- **基座项目**：**[dsh-hud-haloflux](https://github.com/ACyCar1o/dsh-hud-haloflux)** by **竹子Away（ACyCar1o）** · [B 站](https://space.bilibili.com/8124574) · [GitHub](https://github.com/ACyCar1o)
  —— HUD 移植、数据服务与多 Agent 探针的原始实现来自该项目；本仓库在其之上重做了五套风格的渲染与可调参数体系。
- **视觉原作**：**HALOFLUX** by **Ryder191**（`RYDER CODE / Ms MAIKEBAIs CAT`，B 站：**麦克白夫人的猫**）
  · [GitHub](https://github.com/Ryder191/haloflux) · [B 站](https://space.bilibili.com/485939159) · [演示视频](https://www.bilibili.com/video/BV1dhn163E2V)
- **壁纸宿主**：[Lively Wallpaper](https://github.com/rocksdanister/lively)（GPL-3.0）by rocksdanister
- 感谢在 HALOFLUX 之上做 DSH 移植与 HUD 探索的社区项目（见下）

### 设计参考（未复用其代码）

| 项目 | 参考点 |
|---|---|
| [Ke-wood/dsh-haloflux](https://github.com/Ke-wood/dsh-haloflux) | 最早将 HALOFLUX 接入 DSH Web GUI，验证「会话数据驱动光环」可行 |
| [Michael-ZAG/dsh-haloflux](https://github.com/Michael-ZAG/dsh-haloflux) | HUD 面板布局、相位环与上下文弧 |
| [b1ub1u/dsh-hud-haloflux-live2](https://github.com/b1ub1u/dsh-hud-haloflux-live2) | 多平台同屏；其「`setwp --file reload` 会泄漏 2–3.5 GB WebView 进程」的实测结论影响了本项目的守护策略 |
| [caihao373-star/agent-halo](https://github.com/caihao373-star/agent-halo) | 多智能体监控与规划进度环，为「其他 AI」面板提供参考 |

---

## 十一、许可与权益（务必阅读）

| 部分 | 许可 | 能不能商用 | 要求 |
|---|---|---|---|
| **视觉引擎** `haloflux/` | HALOFLUX **PolyForm Noncommercial 1.0.0** | ❌ **严禁任何商业用途** | 必须保留版权声明、注明作者与仓库链接 |
| **二次开发脚本** `dsh-hud/` | **MIT**（见 `LICENSE-MIT`） | ✅ 可用（视觉部分仍受上一条约束） | 保留版权与许可声明 |
| **背景音乐** `haloflux/audio/` | 原作者以 **CC0** 发布 | ✅ | 无 |
| **你的数据** | 只留本机 | — | 不读取登录凭据，不上传任何内容 |

**「商业用途」包括**（原作明文列举）：在公司内部或代表公司使用、集成到商业产品/服务、接单或有偿项目、
出售软件或它的产出（**付费壁纸、模板、素材、视频**）、**商业广告与推广**。原作不提供任何商业授权。

**转发到壁纸平台**（Steam 创意工坊 / Wallpaper Engine / Lively 等）时，简介里必须直接写：

```
Original work: HALOFLUX by Ryder191 (RYDER CODE / Ms MAIKEBAIs CAT)
Source: https://github.com/Ryder191/haloflux
```

**发到抖音 / B 站 / 小红书 / YouTube / X 等平台**：必须在文案、标题或简介里直接注明
`来源：HALOFLUX，作者 Ryder191 - https://github.com/Ryder191/haloflux`（不能只写在评论区）。

完整条款见 **[NOTICE.md](NOTICE.md)** 与 **[LICENSE](LICENSE)**。

> 当前版本见 [`VERSION`](VERSION) · 每个版本改了什么见 [CHANGELOG.md](CHANGELOG.md)
