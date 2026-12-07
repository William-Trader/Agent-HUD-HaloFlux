# 首次部署指南（写给「别人的 agent」）

> 这份文档不是给人看的安装说明，而是**给另一个 agent 执行的部署契约**：每一步都写了判据、命令、期望输出和失败后的动作。
> 人类向的图文安装见 [INSTALL.md](../INSTALL.md)；本文件只讲**换一台机器时怎么按性能布设、怎么把本地 agent 网关链路接起来**。

适用范围：Windows 10/11、普通用户权限（不需要管理员）、单机自用。
前置许可：视觉引擎 `haloflux/` 为 PolyForm Noncommercial 1.0.0，**仅限个人非商业使用**，详见 [NOTICE.md](../NOTICE.md)。

---

## 0. 执行前先确认四件事

| 检查 | 命令 | 通过判据 |
|---|---|---|
| Node 版本 | `node -v` | ≥ v22（`node:sqlite` 缺失会掉面板） |
| 目录结构 | `Test-Path .\haloflux\lab.html` | `True`（`dsh-hud\` 与 `haloflux\` 必须同级） |
| 端口空闲 | `Get-NetTCPConnection -LocalPort 7788 -State Listen` | 无输出；有输出先看第 7 节 |
| 屏幕数量 | `Get-CimInstance Win32_VideoController` | 记录显示器数，第 4 步选屏要用 |

任一项不通过就**停在这里**，不要继续下面的步骤。

---

## 1. 性能勘察 → 选档位（决定后面怎么布）

先跑硬件探针，拿真实数据，不要凭机器型号猜：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\hw-probe.ps1
```

输出是单行 JSON：

```json
{"cpu":{"name":"...","cores":24,"threads":32},"gpus":[{"name":"...","mem":...,"driver":"..."}],
 "ram":{"total":...,"free":...},"gpuUse":[...],"cpuUse":3.1}
```

按下面这张表选档（在壁纸设置面板里选，写进 `bridge.js` 的 `HF_CFG.perf`）：

| 机器特征（来自探针） | 档位 | 依据 |
|---|---|---|
| 独显 + 显存 ≥ 6 GB + 内存 ≥ 16 GB | `GPU 加速 · 高画质`（dpr 1.75，`M_QP` 上限 1.0） | 有独立光栅化带宽，bloom 与粒子铺满不吃亏 |
| 核显 / 轻薄本，内存 8–16 GB | `平衡`（dpr 1.4，`M_QP` 上限 0.8） | 默认档；`M_QP` 会自动在 0.35–0.8 之间收敛 |
| 核显 + 内存 < 8 GB，或走远程桌面 / 虚拟屏 | `省电 · 低占用`（dpr 1.0，`M_QP` 上限 0.45） | 省电档把 dpr 压到 1.0，粒子数与帧率一起降 |

实测基线（3840×2160 / i9-14900KF，供对照，不是承诺值）：

| 场景 | CPU（单核占比） | 内存 |
|---|---|---|
| 数据服务 `server.mjs` | ≈0.3% | 70–110 MB |
| 壁纸 · 待命 | ≈2–4% | ≈0.8–1.1 GB |
| 壁纸 · 工作中 | ≈30–41% | ≈1.1–1.3 GB |

> 内存大头是 Lively / WebView2 的基线，换任何网页壁纸都差不多，不要试图用改脚本把它降下来。

**画质与风格的取舍**（同一档位下）：

- 省电档优先用 `流式 FLOW` 或 `瀑布 CASCADE`（结构线条为主，粒子少）
- `星云 NEBULA` / `极光 AURORA` 的大面积叠加层最吃填充率，低配机器上不要作为常驻风格
- 出现持续掉帧时，先降档位，再考虑调 `bridge.js` 里的 `devicePixelRatio` 与 `LOAD`

---

## 2. 本地 agent 网关链路（布设前先理解它读什么）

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

## 3. 一次装好（幂等，可重复执行）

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

## 4. 接到桌面上（含多屏选择）

1. `winget install --id rocksdanister.LivelyWallpaper`
2. Lively → 添加壁纸 → **URL** → `http://127.0.0.1:7788/wall`
   （或用 `dsh-hud\wall-proj` 作为壁纸工程）
3. 选屏：默认**优先 iPad / spacedesk 虚拟屏，否则主屏**，由 `fix-wallpaper-screen.ps1` 在守护启动时自动执行

手动指定屏幕：

```powershell
# 先看当前映射（Lively 把 monitor 编号写在 WallpaperLayout.json 的 LivelyScreen.Index）
Get-Content "$env:LOCALAPPDATA\Lively Wallpaper\WallpaperLayout.json"

# 手动钉到第 3 块屏
Lively.exe setwp --file "<Lively 库路径>" --monitor 3
```

> 插拔显示器后不要手改编号，重跑 `dsh-hud\recover-wallpaper.cmd` 即可。

---

## 5. 可选：让 agent 的反应更快（Codex Hooks）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install-codex-hooks.ps1
```

- 用户级安装，自动备份 `hooks.json`；`-Uninstall` 回滚
- 装完到 **Codex 桌面版 → 设置 → Hooks** 点一次「信任」
- 覆盖 `UserPromptSubmit / PreModelRequest / PostModelRequest / PreToolUse / PostToolUse / PermissionRequest / Stop / Interrupt`
- 转发链：Codex Hook → `dsh-hud\codex-hook.mjs`（<1 秒退出）→ `POST /hook`
- 只转事件名与工具名，**不读** prompt / 代码 / 工具输入输出

---

## 6. 验收（缺一项都不算装好）

```powershell
# ① 服务活着
(Invoke-RestMethod http://127.0.0.1:7788/stats) | Format-List clients,pageHidden,pageFps,pageErr,rssMB

# ② 真有 agent 数据
(Invoke-RestMethod http://127.0.0.1:7788/state) | Select-Object rate,@{n='agents';e={$_.agents.Count}},@{n='feed';e={$_.feed.Count}}

# ③ 守护与端口
Get-NetTCPConnection -LocalPort 7788 -State Listen
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*dsh-hud*server.mjs*' }
```

判据：

| 项 | 期望 |
|---|---|
| `pageErr` | 空字符串（有内容就是页面脚本报错，先修这个） |
| `pageFps` | 待命 20+；低于 15 说明档位选高了 |
| `clients` | ≥1（Lively 那个客户端） |
| `agents` | ≥1；全机 roster 会把未运行的 agent 暗显保留，0 才是不正常 |
| `feed` | 有最近工具调用（名字 / 耗时 / ok） |
| 可见终端窗口 | 0（后台必须零窗口） |

`/state` 里 `feed` 为空时，画面中心会显示「最近调用」而非「待命」——这是设计行为；但若 `rate` 长期为 0 且 `feed` 一直空，说明**这台机器没有接上任何 agent**，回第 2 节检查会话目录。

---

## 7. 故障矩阵

| 症状 | 根因 | 处置 |
|---|---|---|
| 壁纸突然消失 | 常驻进程被塞进 DSH 的 `KILL_ON_JOB_CLOSE` Job，Job 关闭时连带杀掉 | 双击 `dsh-hud\recover-wallpaper.cmd`；以后**不要**从 agent 命令里启动常驻进程 |
| agent 命令永不返回 / 会话卡住 | 同上：常驻进程占着 Job，Job 不空 | 用 `dsh-hud\stack.ps1` 清理重复实例；`install.ps1` 里已有 WMI `Win32_Process.Create` 逃逸 |
| `desktop update: task inspection timed out` | 卡住的命令让任务排空检查 10 秒超时 | 先 `stack.ps1`，再重启会话 |
| 7788 被占用 | 上一次的 node 没退干净 | `stack.ps1`（会按命令行精确匹配 `dsh-hud*server.mjs` 再杀） |
| 白屏 / 一直显示「等待 dsh-hud 服务」 | 服务没起或 SSE 断了 | 看 `dsh-hud\server.log`；`/stats` 不通就 `start.ps1` |
| 壁纸跑到别的屏 | 选屏脚本优先 spacedesk | `fix-wallpaper-screen.ps1` 或 `setwp --monitor N` |
| 掉帧 | 档位过高 / 分辨率为 4K | 降一档；再调 `devicePixelRatio`、`LOAD` |

日志位置：`dsh-hud\server.log`（服务）、`recover.log`、`wallpaper-screen.log`、`unlock-reload.log`（均在 `.gitignore` 内，不要提交）。

---

## 8. 给执行 agent 的硬性约定

照着做，别自由发挥：

1. **幂等优先**：`install.ps1`、`start.ps1`、`recover-wallpaper.cmd` 都可重复执行；不要手动改注册表或自启项。
2. **不要从 agent 的命令里起常驻进程**（`node server.mjs`、`daemon.ps1`、Lively）。Windows 上它们会被塞进 Job，导致壁纸被杀或命令不返回。必须起时用 `stack.ps1` 的 `conhost --headless` 路径。
3. **先数据后画面**：`/state` 没数据时不要调风格、调画质；那不是渲染问题。
4. **改档位不重装**：档位写在 `bridge.js` 的 `HF_CFG.perf`，也可以直接在壁纸设置面板里点。
5. **不碰凭据**：本项目只读会话与媒体状态，**不读**任何登录凭据 / cookie；如果你在执行时看到了 `credentials` 之类目录，跳过。
6. **卸载走文档**：见 [INSTALL.md](../INSTALL.md#卸载干净)，顺序是「删自启 → 停守护 → 停 node → 删目录」，顺序反了守护会把 node 拉回来。
7. **回报格式**：部署完只回报四项——`node -v`、所选档位、`/stats` 的 `pageFps`/`pageErr`、`/state` 的 `agents` 与 `feed` 数量。其余不用贴。

---

## 9. 换机器时的最小清单

| 必须带走 | 不必带走 |
|---|---|
| `dsh-hud/`、`haloflux/`、`dsh-hud/wall-proj/` | `node_modules`（本项目服务端零第三方依赖） |
| `README.md` / `INSTALL.md` / `NOTICE.md` / `LICENSE` / `LICENSE-MIT` | `*.log`、`.external.json`、`.media.json`、`*.bak*` |
| 本文件（部署契约） | `bridge.js.bak*` 等编辑备份 |

到新机器后：第 0 节四项检查 → 第 1 节选档 → 第 3 节安装 → 第 4 节接壁纸 → 第 6 节验收。