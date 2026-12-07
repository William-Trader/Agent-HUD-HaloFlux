# 依赖与出处（DEPENDENCIES & ORIGIN）

> 项目名称：**AGENT TERMINAL**（个人智能体动画化显示终端 / PERSONAL AGENT ANIMATED DISPLAY TERMINAL）
>
> 本文件记录本项目的全部外部依赖、来源与许可。分发、二次开发、分享时请一并保留。

---

## 一、项目身份

- **名称**：AGENT TERMINAL
- **中文名**：个人智能体动画化显示终端
- **作者**：竹子Away（ACyCar1o）· B 站 https://space.bilibili.com/8124574 · GitHub https://github.com/ACyCar1o
- **代码许可**：`dsh-hud/` 目录 = **MIT**（见 `LICENSE-MIT`）
- **视觉许可**：`haloflux/` 目录 = **HALOFLUX, PolyForm Noncommercial 1.0.0**（见 `LICENSE`）

## 二、视觉原作（必须保留署名）

原作：**HALOFLUX** by **Ryder191**

- 署名：`RYDER CODE / Ms MAIKEBAIs CAT`
- B 站：麦克白夫人的猫 <https://space.bilibili.com/485939159>
- GitHub：<https://github.com/Ryder191/haloflux>
- 原作视频：<https://www.bilibili.com/video/BV1dhn163E2V>
- 许可：**PolyForm Noncommercial 1.0.0**（仅限个人非商业使用，禁止任何商业用途）

Required Notice（原作要求，必须保留）：

```
Required Notice: Copyright (c) 2026 Ryder191 (RYDER CODE / Ms MAIKEBAIs CAT) - https://github.com/Ryder191/haloflux
Required Notice: Noncommercial use only. Any commercial use is strictly prohibited. No commercial licenses are offered.
```

> 本项目是 **基于 HALOFLUX 修改** 的衍生作品。修改版必须注明「modified from HALOFLUX / 基于 HALOFLUX 修改」。

## 三、运行依赖

| 依赖 | 用途 | 版本 / 许可 | 必需 |
| --- | --- | --- | --- |
| **Node.js** | 数据服务 `server.mjs`（127.0.0.1:7788） | ≥ 22，MIT | 是 |
| **Lively Wallpaper** | 壁纸宿主（挂载网页壁纸） | GPL-3.0，rocksdanister | 是 |
| **Microsoft Edge WebView2** | 页面渲染 | 随 Windows / Edge 发布 | 是 |
| **PowerShell** | 守护/恢复脚本（`daemon.ps1` 等） | Windows 自带 | 是 |
| **CC Switch** | 只读读取 `model_pricing`（用量费用估算） | 第三方，可选 | 否 |
| **Agent CLI**（Codex / Claude Code / WorkBuddy / Kimi / Copilot / Grok / ZCode / Pi / ChatGPT） | 只读状态与使用数据源 | 各自许可 | 否 |

## 四、数据来源（只读）

- `~/.dsh/sessions` — DSH 会话记录
- `~/.codex`、`~/.workbuddy`、`~/.claude` — 各 agent 会话/日志
- Windows 系统媒体会话（SMTC）— 播放器状态
- ChatGPT 桌面版界面（UI Automation）— 窗口状态
- CC Switch 数据库 `model_pricing` — 模型定价
- Lively 宿主 API — CPU / GPU / 内存

> 服务只监听 `127.0.0.1`，不向任何服务器上传数据；不读取登录凭据、cookie 或账号密码。

## 五、背景音乐

`haloflux/audio/sw421k.mp3` = **「Synthwave 421k」**，出自 *Pixelsphere* 原声，作者 **cynicmusic**，
以 **CC0** 发布于 <https://opengameart.org/users/cynicmusic>，不受 PolyForm 许可约束。

## 六、字体

界面统一字体：**JetBrains Mono**（数字/英文）→ **MiSans** → **HarmonyOS Sans SC** → 系统等宽字体。
字体由系统提供，本项目不内嵌字体文件。

## 七、分发要求

1. 完整保留 `LICENSE`、`LICENSE-MIT`、`NOTICE.md`、本文件。
2. 注明「**AGENT TERMINAL**（基于 HALOFLUX 修改）」，并保留 HALOFLUX 原作者署名与链接。
3. 任何形式商业用途均被禁止（见 `NOTICE.md`）。
4. 不得冒充为原创作品。

## 八、历史

- 项目原名：**DSH × HALOFLUX**（`dsh-hud-haloflux`）。
- 2026-12 起更名为 **AGENT TERMINAL**，新增多显示模式（流式 / 云图 / 轨道 / 星格）、设置面板与多 Agent 显示。
