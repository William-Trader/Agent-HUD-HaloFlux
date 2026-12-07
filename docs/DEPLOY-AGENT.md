# 首次部署指南（写给「别人的 agent」）

> 这份文档不是给人看的安装说明，而是**给另一个 agent 执行的部署契约**：每一步都写了判据、命令、期望输出和失败后的动作。
> 人类向的图文安装见 [INSTALL.md](../INSTALL.md)；本文件只讲**换一台机器时怎么按性能布设、怎么把本地 agent 网关链路接起来、怎么一轮轮调到最优**。

适用范围：Windows 10/11、普通用户权限（不需要管理员）、单机自用。
前置许可：视觉引擎 `haloflux/` 为 PolyForm Noncommercial 1.0.0，**仅限个人非商业使用**，详见 [NOTICE.md](../NOTICE.md)。

---

## 0. 执行前先确认四件事

| 检查 | 命令 | 通过判据 |
|---|---|---|
| Node 版本 | `node -v` | ≥ v22（`node:sqlite` 缺失会掉面板） |
| 目录结构 | `Test-Path .\haloflux\lab.html` | `True`（`dsh-hud\` 与 `haloflux\` 必须同级） |
| 端口空闲 | `Get-NetTCPConnection -LocalPort 7788 -State Listen` | 无输出；有输出先看第 10 节 |
| 屏幕数量 | `Get-CimInstance Win32_VideoController` | 记录显示器数，第 7 节选屏要用 |

任一项不通过就**停在这里**，不要继续下面的步骤。

---

## 1. 性能勘察 → 选档位

先跑硬件探针，拿真实数据，不要凭机器型号猜：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\hw-probe.ps1
```

输出是单行 JSON：

```json
{"cpu":{"name":"...","cores":24,"threads":32},"gpus":[{"name":"...","mem":...,"driver":"..."}],
 "ram":{"total":...,"free":...},"gpuUse":[...],"cpuUse":3.1}
```

| 机器特征（来自探针） | 档位 | 依据 |
|---|---|---|
| 不确定 / 首次部署 | `自动 · 按机器适配` | 程序按 `hardwareConcurrency` 与 `deviceMemory` 自选：≥16 线程且 ≥8 GB → 电影；≥8 线程 → 标准；否则省电。先跑自动，第 9 节验收不过再手动钉死 |
| 独显 + 显存 ≥ 6 GB + 内存 ≥ 16 GB | `电影 · 高画质`（dpr 2.0，`M_QP` 上限 1.0） | 有独立光栅化带宽，bloom 与粒子铺满不吃亏 |
| 核显 / 轻薄本，内存 8–16 GB | `标准 · 平衡`（dpr 1.5，`M_QP` 上限 0.8） | 默认档；`M_QP` 会自动在 0.35–0.8 之间收敛 |
| 核显 + 内存 < 8 GB，或走远程桌面 / 虚拟屏 | `省电 · 低占用`（dpr 1.0，`M_QP` 上限 0.45） | 省电档把 dpr 压到 1.0，粒子数与帧率一起降 |

**探针读数注意**：`Win32_VideoController.AdapterRAM` 是 DWORD，会把显存截成 4 GB；台式机/笔记本的桌面 3D 负载常落在**核显**上。判断"有没有独显"用 `nvidia-smi` 交叉验证，别只看探针里的 `gpuUse`。

实测基线（3840×2160 / i9-14900KF，供对照，不是承诺值）：

| 场景 | CPU（单核占比） | 内存 |
|---|---|---|
| 数据服务 `server.mjs` | ≈0.3% | 70–110 MB |
| 壁纸 · 待命 | ≈2–4% | ≈0.8–1.1 GB |
| 壁纸 · 工作中 | ≈30–41% | ≈1.1–1.3 GB |

> 内存大头是 Lively / WebView2 的基线，换任何网页壁纸都差不多，不要试图用改脚本把它降下来。

---

## 2. 先装壁纸宿主（不要跳过）

**顺序要求：宿主没装好，后面所有验收都是空的。** 壁纸不是网页，必须有宿主进程渲染。

```powershell
# ① 装 Lively（推荐）
winget install --id rocksdanister.LivelyWallpaper

# ② 没有 winget 时：去 https://github.com/rocksdanister/lively/releases 下安装包手动装

# ③ 校验：进程、版本、WebView2 运行时
Get-Process Lively -ErrorAction SilentlyContinue | Select-Object Name,Path
Test-Path "$env:ProgramFiles (x86)\Microsoft\EdgeWebView\Application"

# ④ 校验：宿主能看到本地页面
Invoke-WebRequest http://127.0.0.1:7788/wall -UseBasicParsing | Select-Object StatusCode
```

判据：

| 项 | 期望 | 不满足时 |
|---|---|---|
| Lively 进程 | 存在 | 先装宿主，别急着调 HUD |
| WebView2 运行时 | `True` | 装 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)，否则 Lively 白屏 |
| `/wall` 状态码 | 200 | 服务没起，回第 6 节 |

> Wallpaper Engine 也能用，但本项目按 Lively 的 `setwp` / `--pause-event` 写了守护逻辑，**优先 Lively**。

---

## 3. 首次启动：把本机全部 agent 识别进来

程序内置 9 个 agent 探针，但**探针只读目录——目录不存在就等于这个 agent 不存在**。所以首次部署必须做一遍「发现 → 核对 → 补录」。

### 3.1 全量发现（先看机器上到底有什么）

```powershell
# 一次性列出所有已知 agent 的数据目录与最近修改时间
$paths = [ordered]@{
  'DSH'            = "$env:USERPROFILE\.dsh\sessions"
  'Codex'          = "$env:USERPROFILE\.codex\sessions"
  'WorkBuddy'      = "$env:USERPROFILE\.workbuddy"
  'Claude Code'    = "$env:USERPROFILE\.claude\projects"
  'Kimi Code'      = "$env:USERPROFILE\.kimi-code\sessions"
  'GitHub Copilot' = "$env:USERPROFILE\.copilot\session-state"
  'Grok Build'     = "$env:USERPROFILE\.grok\sessions"
  'ZCode'          = "$env:USERPROFILE\.zcode\cli\db\db.sqlite"
  'Pi'             = "$env:USERPROFILE\.pi"
}
foreach ($k in $paths.Keys) {
  $p = $paths[$k]
  if (Test-Path $p) {
    $t = (Get-Item $p).LastWriteTime
    "{0,-15} OK   {1}  {2}" -f $k, $t.ToString('MM-dd HH:mm'), $p
  } else {
    "{0,-15} --   (未安装/无数据)" -f $k
  }
}
```

### 3.2 探针各自读什么（排错时按这张表对）

| Agent | 探针路径 | 识别到的信号 |
|---|---|---|
| DSH | `~/.dsh/sessions/**/session*.jsonl.zstd` | 会话、工具调用事件流（主数据源） |
| Codex | `~/.codex/sessions/rollout-*.jsonl`、`~/.codex/session_index.jsonl` | 会话与工具事件；可再加 Hooks 实时推送 |
| WorkBuddy | `~/.workbuddy/workbuddy.db`、`sessions/*.json`、`projects/` | 任务标题与状态 |
| Claude Code | `~/.claude/projects/**/*.jsonl` | 会话与工具调用 |
| Kimi Code | `~/.kimi-code/sessions/**/wire.jsonl` | 会话事件 |
| GitHub Copilot | `~/.copilot/session-state/**/events.jsonl` | 会话事件 |
| Grok Build | `~/.grok/sessions/**/chat_history.jsonl` | 会话事件 |
| ZCode | `~/.zcode/cli/db/db.sqlite`（只读） | 会话记录 |
| Pi | `~/.pi/*.jsonl` | 会话记录 |

补充：`~/.cc-switch/cc-switch.db` 只用于读模型/供应商信息，不算 agent 阵容。

### 3.3 核对「程序里真的认到了」

```powershell
$s = Invoke-RestMethod http://127.0.0.1:7788/state
$s.agents | Select-Object id,name,state,title | Format-Table -AutoSize
"agents=$(@($s.agents).Count)  feed=$(@($s.feed).Count)  rate=$($s.rate)"
```

判据：

- 3.1 里标 `OK` 的 agent，3.3 的 `agents` 里**必须都能看到**（未运行的会暗显保留，但要在列表里）
- 数量对不上 → 该 agent 的目录结构变了（版本升级改了落盘格式），按 3.2 的表核对实际文件名
- `feed` 为空但 `agents` 有值 → 数据目录在、但没有最近 30 分钟内的真实调用；让它跑一次工具再验
- **状态口径**：日志静默 8 秒即判「空闲」，8–45 秒空闲，超过 30 分钟「未运行」。若某个 agent 长期显示「思考中」，先确认它的日志是否真的在写——真在干活的 agent 一定持续写日志

> **不要伪造 agent**。探针只认目录，认不到就是"没装/没数据"，不要为了凑数改代码或造会话文件；这与本项目的许可与隐私约定冲突。

---

## 4. 按这台机器的实际情况调布局

同一套 HUD 在不同机器上要**改布局，不是改字体**。按分辨率、DPI、屏数三件事决定：

| 机器情况 | 布局动作 |
|---|---|
| 4K 单屏（3840×2160） | 全屏壁纸；dpr 已由档位封顶（电影 3.0 / 标准 2.0 / 省电 1.5），**密度** `1.2–1.4`，让环带与面板填满不留大空洞 |
| 2K / 1080p 单屏 | 密度 `1.0–1.2`；面板高度会自动 clamp，不要手动拉伸 |
| 笔记本高 DPI（缩放 125–150%） | 密度降到 `1.0`，避免面板字挤在一起；`devicePixelRatio` 跟随档位即可，不要再叠缩放 |
| 双屏 / 三屏 | 壁纸**只挂一块屏**（第 7 节选屏），另一块留给工作区；两块都挂会翻倍吃显存 |
| 竖屏 / 便携屏 | 换 `流式 FLOW` 或 `瀑布 CASCADE`（纵向结构），不要用 `星轨 ORBIT`（圆心在小宽度里会挤成一团） |
| 21:9 超宽 | `瀑布 CASCADE` 或 `星云 NEBULA` 铺满；`神经 SYNAPSE` 在超宽下节点会被拉散 |
| 远程桌面 / spacedesk 虚拟屏 | 档位 `省电`；打开「减少动效」停掉 ±2px 镜头漂移，虚拟屏上漂移会被放大成抖动 |

可动的旋钮（都在壁纸设置面板里，改完立即生效、无需重启）：

| 旋钮 | 作用 | 建议 |
|---|---|---|
| 性能档位 | dpr 与 `M_QP` 上限 | 按第 1 节选，先定档再调别的 |
| 风格预设 | 当前风格的 3 套一键参数 | 先套预设，再微调；换风格自动换参数组 |
| 风格参数 | 4–5 项，**只作用于当前风格** | 大屏调高数量类（树突/卫星/水滴/光结），小屏调低 |
| 后期 | 辉光 / 暗角 / 颗粒 / 扫描线 / 读数暗底 / 镜头漂移 | 默认即出厂观感；虚拟屏把「镜头漂移」调到 0 |
| 密度 | 粒子数、信息密度 | 大屏调高、小屏调低 |
| 辉光 | bloom 强度 | 暗环境可降，避免糊住中心区 |
| 减少动效 | 停漂移/降幅度 | 虚拟屏、晕动敏感、录屏时打开 |
| 标签 | 是否显示文字标注 | 小屏建议关，减少重叠 |

布局验收只有三条：**面板不重叠、画面无大块空洞、中心任务卡不被遮挡**。三条都过才进第 9 节调优。

---

## 5. 本地 agent 网关链路（布设前先理解它读什么）

整条链**只在本机**，不出网：

```
各 agent 的本地落盘                          探针                     聚合                渲染
~/.dsh/sessions/<ws>/session-*.jsonl.zstd ─┐
~/.dsh/storages/cost-meter（用量账本）      ├─→ server.mjs (127.0.0.1:7788) ─→ SSE /stream ─→ bridge.js ─→ haloflux ─→ Lively
~/.codex · ~/.workbuddy · ~/.claude 会话  ─┤      ↑ /hook（Codex Hooks 事件推送）                （注入 lab.html）
系统媒体会话（QQ 音乐 / Spotify）         ─┤
ChatGPT 桌面版（UI Automation）           ─┘
```

| 链路 | 接入方式 | 触发条件 |
|---|---|---|
| DSH 会话 | 轮询 `~/.dsh/sessions`，每 500 ms 增量解码多帧 zstd | 默认开启，无需配置 |
| Codex | ①轮询 `~/.codex/sessions`；②Hooks 事件推送 `/hook` | 装了 Codex 桌面版再加 Hooks，反应更快 |
| WorkBuddy | 事件流为主，`workbuddy-probe.ps1` 为 OCR 备用探针 | 平时不运行备用探针 |
| Claude Code / Kimi Code / Copilot / Grok / ZCode / Pi | `agents.mjs` 只读探针 | 有会话目录就自动出现在「其他 AI」 |
| ChatGPT 桌面版 | `external.ps1` 走 UI Automation | 需要该窗口存在 |
| 媒体播放器 | `media.ps1` 读系统媒体会话 | 有播放器在放歌即可 |

对外只开这些端点（全部 `127.0.0.1`）：

| 端点 | 用途 |
|---|---|
| `/wall` | 壁纸页面（Lively 加载这个） |
| `/stream` | SSE 实时事件流 |
| `/state` | 当前快照（agents / feed / sessions / rate） |
| `/stats` | 自检：rss、clients、pageFps、pageErr |
| `/hook` | 接收 agent 钩子事件（POST） |
| `/media` `/external` `/usage` `/hardware` | 面板数据 |

**布设原则**：先让 `/state` 有数据，再谈画面。数据是空的，换什么风格都是空转。

---

## 6. 一次装好（幂等，可重复执行）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install.ps1
```

它做四件事，全部可重复执行：

1. 校验 `node` 与 `haloflux\lab.html`
2. 写 `%Startup%\dsh-hud-start.vbs`（自动使用**当前路径**，换目录要重跑）
3. 通过 `wscript` 拉起 `start.ps1` → `daemon.ps1`（选屏 + 解锁监听 + 单实例守护）
4. 打印 Lively 的接入步骤

期望输出里必须出现：

```
node: C:\Program Files\nodejs\node.exe
已写入开机自启：...\Startup\dsh-hud-start.vbs
服务已启动：rss=NN MB
```

看到 `服务未响应` 就单独跑 `dsh-hud\start.ps1` 取报错，不要盲目重装。

---

## 7. 接到桌面上（含多屏选择）

1. Lively → 添加壁纸 → **URL** → `http://127.0.0.1:7788/wall`
   （或用 `dsh-hud\wall-proj` 作为壁纸工程）
2. 选屏：默认**优先 iPad / spacedesk 虚拟屏，否则主屏**，由 `fix-wallpaper-screen.ps1` 在守护启动时自动执行

手动指定屏幕：

```powershell
# 先看当前映射（Lively 把 monitor 编号写在 WallpaperLayout.json 的 LivelyScreen.Index）
Get-Content "$env:LOCALAPPDATA\Lively Wallpaper\WallpaperLayout.json"

# 手动钉到第 3 块屏
Lively.exe setwp --file "<Lively 库路径>" --monitor 3
```

> 插拔显示器后不要手改编号，重跑 `dsh-hud\recover-wallpaper.cmd` 即可。

---

## 8. 可选：让 agent 的反应更快（Codex Hooks）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install-codex-hooks.ps1
```

- 用户级安装，自动备份 `hooks.json`；`-Uninstall` 回滚
- 装完到 **Codex 桌面版 → 设置 → Hooks** 点一次「信任」
- 覆盖 `UserPromptSubmit / PreModelRequest / PostModelRequest / PreToolUse / PostToolUse / PermissionRequest / Stop / Interrupt`
- 转发链：Codex Hook → `dsh-hud\codex-hook.mjs`（<1 秒退出）→ `POST /hook`
- 只转事件名与工具名，**不读** prompt / 代码 / 工具输入输出

---

## 9. 多轮调优：直到显示效果最优

**一轮不算完。** 按下面 4 轮跑，每轮都要有读数，不能凭"看起来还行"。

### 第 1 轮 · 冒烟

```powershell
(Invoke-RestMethod http://127.0.0.1:7788/stats) | Format-List clients,pageHidden,pageFps,pageErr,rssMB
```

过：`pageErr` 为空、`clients` ≥1、`pageFps` > 0。不过：先修页面脚本错误，别调画质。

### 第 2 轮 · 数据完整

```powershell
$s = Invoke-RestMethod http://127.0.0.1:7788/state
$s.agents | Format-Table id,name,state,title
$s.feed | Select-Object -First 8 name,ms,ok,title
```

过：3.1 里 `OK` 的 agent 全部出现；`feed` 有真实工具名与耗时。

### 第 3 轮 · 布局

在壁纸上**看四个角与中心**：面板不重叠、无空洞、中心任务卡不被环带压住。不满足就按第 4 节换风格/调密度，然后重跑本轮。

### 第 4 轮 · 稳态性能

让它跑 10–30 分钟真实任务，再取：

```powershell
(Invoke-RestMethod http://127.0.0.1:7788/stats) | Select-Object pageFps,pageDpr,pageW,pageH,rssMB
Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 5
```

| 指标 | 目标 | 不达标怎么办 |
|---|---|---|
| `pageFps` | ≥ 24（30 更佳） | 降一档 → 仍低就换低粒子风格 → 再降密度 |
| 进程内存 | ≤ 1.5 GB | 关掉第二块屏的壁纸实例 |
| 单核 CPU（工作时） | ≤ 45% | 同上；`M_QP` 会自动收敛，别手动锁死 |

### 收敛判据与收工格式

连续两轮四项都达标 → 收工。回报只贴这四行：

```
node -v        : v22.x
档位 / 风格    : balanced / CASCADE
pageFps/pageErr: 26.4 / (空)
agents / feed  : 5 / 12
```

> 若第 4 轮连续两次不达标，**不要继续堆调参**：把机器配置、档位、`pageFps`、所选风格报回来，判定为"该机器不适合常驻"，改用 `省电` + 手动开壁纸。

---

## 10. 故障矩阵

| 症状 | 根因 | 处置 |
|---|---|---|
| 壁纸突然消失 | 常驻进程被塞进 DSH 的 `KILL_ON_JOB_CLOSE` Job，Job 关闭时连带杀掉 | 双击 `dsh-hud\recover-wallpaper.cmd`；以后**不要**从 agent 命令里启动常驻进程 |
| agent 命令永不返回 / 会话卡住 | 同上：常驻进程占着 Job，Job 不空 | 用 `dsh-hud\stack.ps1` 清理重复实例；`install.ps1` 里已有 WMI `Win32_Process.Create` 逃逸 |
| `desktop update: task inspection timed out` | 卡住的命令让任务排空检查 10 秒超时 | 先 `stack.ps1`，再重启会话 |
| 7788 被占用 | 上一次的 node 没退干净 | `stack.ps1`（会按命令行精确匹配 `dsh-hud*server.mjs` 再杀） |
| 白屏 / 一直显示「等待 dsh-hud 服务」 | 服务没起、SSE 断了，或 WebView2 缺失 | 看 `dsh-hud\server.log`；`/stats` 不通就 `start.ps1`；WebView2 缺失按第 2 节装 |
| Lively 装了但壁纸是纯色 | 没选 URL 或 URL 打错 | 重新添加 `http://127.0.0.1:7788/wall` |
| 壁纸跑到别的屏 | 选屏脚本优先 spacedesk | `fix-wallpaper-screen.ps1` 或 `setwp --monitor N` |
| 掉帧 | 档位过高 / 4K / 双屏重复挂载 | 降档 → 减密度 → 只挂一块屏 |

日志位置：`dsh-hud\server.log`（服务）、`recover.log`、`wallpaper-screen.log`、`unlock-reload.log`（均在 `.gitignore` 内，不要提交）。

---

## 11. 给执行 agent 的硬性约定

照着做，别自由发挥：

1. **幂等优先**：`install.ps1`、`start.ps1`、`recover-wallpaper.cmd` 都可重复执行；不要手动改注册表或自启项。
2. **不要从 agent 的命令里起常驻进程**（`node server.mjs`、`daemon.ps1`、Lively）。Windows 上它们会被塞进 Job，导致壁纸被杀或命令不返回。必须起时用 `stack.ps1` 的 `conhost --headless` 路径。
3. **宿主要先装**：没有 Lively/WebView2 就不存在"显示效果"，不要拿浏览器截图当验收。
4. **agent 只认真实目录**：不伪造会话、不改探针去凑阵容。
5. **先数据后画面**：`/state` 没数据时不要调风格、调画质；那不是渲染问题。
6. **改档位不重装**：档位写在 `bridge.js` 的 `HF_CFG.perf`，也可以直接在壁纸设置面板里点。
7. **至少 4 轮验收**：冒烟 → 数据 → 布局 → 稳态，每轮留读数。
8. **不碰凭据**：本项目只读会话与媒体状态，**不读**任何登录凭据 / cookie；看到 `credentials` 之类目录跳过。
9. **卸载走文档**：见 [INSTALL.md](../INSTALL.md#卸载干净)，顺序是「删自启 → 停守护 → 停 node → 删目录」，顺序反了守护会把 node 拉回来。
10. **回报格式**：只回报第 9 节那四行指标，其余不用贴。

---

## 12. 换机器时的最小清单

| 必须带走 | 不必带走 |
|---|---|
| `dsh-hud/`、`haloflux/`、`dsh-hud/wall-proj/` | `node_modules`（本项目服务端零第三方依赖） |
| `README.md` / `INSTALL.md` / `NOTICE.md` / `LICENSE` / `LICENSE-MIT` | `*.log`、`.external.json`、`.media.json`、`*.bak*` |
| 本文件（部署契约） | `bridge.js.bak*` 等编辑备份 |

到新机器后：第 0 节四项检查 → 第 1 节选档 → 第 2 节装宿主 → 第 3 节全量识别 agent → 第 4 节调布局 → 第 6 节安装 → 第 7 节接壁纸 → 第 9 节四轮验收。