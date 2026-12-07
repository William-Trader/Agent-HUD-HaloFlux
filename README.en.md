# DSH × HALOFLUX — Live Session-Driven Desktop Wallpaper

[中文](README.md) | **English**

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-%E2%89%A522-339933)
![License](https://img.shields.io/badge/license-PolyForm%20NC%20%2B%20MIT-lightgrey)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4)

Wires [HALOFLUX](https://github.com/Ryder191/haloflux) — a single-file Canvas sci-fi visualizer —
to **DeepSeek Harness**'s real local session data. The ring's rotation speed, beam bursts and every
number on screen are driven by actual events: idle when you are away, bursting when tools run.

The local music player (QQ Music / Spotify…) and the **ChatGPT desktop app** state are wired into the
same frame, then the whole page is mounted as a **Lively Wallpaper** desktop wallpaper.

> ⚠️ HALOFLUX is licensed under **PolyForm Noncommercial** — **personal, non-commercial use only**.
> Details in [NOTICE.md](NOTICE.md). The on-screen credit is hidden by default; set `SHOW_CREDIT = true` in `bridge.js` to show it again.

> **Source & credits**: this repository is a re-publication of **[dsh-hud-haloflux](https://github.com/ACyCar1o/dsh-hud-haloflux)** by **竹子Away (ACyCar1o)** plus the visual engine **[HALOFLUX](https://github.com/Ryder191/haloflux)** by **Ryder191**. It is **not original work**.
> Licensing is carried over unchanged from the upstream projects: `dsh-hud/` is MIT (`LICENSE-MIT`), `haloflux/` is PolyForm Noncommercial 1.0.0 (`LICENSE`). Upstream credits and `NOTICE.md` are kept intact.

![Overview](docs/screenshots/overview-3.png)

*Live view: the ring accelerates with real DSH session events; the stacked title cards (model + current session, following the ring with a leader line) sit top-right; the task panel shows a `CPU · GPU · RAM` line,
and the bottom-right "Other AI" panel lists Codex / WorkBuddy / Claude Code / ChatGPT with identity colors.*

![Live while tools run](docs/screenshots/demo-3.gif)

## Features

- **Driven by real data** — event rate → ring speed; every tool call → a real beam burst; errors → denser flashes
- **Idle standby** — after ~4 s without events the timeline drops to 10% speed instead of spinning forever
- **Human-readable panels** — current task / progress / tool calls / session desk / today's best / ChatGPT / event rate / tool mix
- **Usage & cost** — today's tokens, spend, balance, cache hit rate, peak/off-peak countdown (from the `dsh-cost-meter` ledger)
- **Local music** — read and control the system media session; the player panel is collapsible
- **Chinese UI** — MiSans for Chinese, JetBrains Mono for Latin/digits
- **Wallpaper-ready** — Lively / Wallpaper Engine project with auto-reconnect when the service restarts

![Panels](docs/screenshots/panels-3.png)

*Bottom rows: current task (with machine status) / tool calls / event rate / tool mix +
progress / usage & cost / session desk / today's best / other AI.*

![Ring data band](docs/screenshots/ring-3.png)

*Ring close-up: card text comes from real token and tool events; paths are masked.*

![Local player](docs/screenshots/player-3.png)

*Local player: reads the Windows media session (QQ Music / Spotify, ...), with prev / play-pause / next.*


## Display modes (6)

Every style in `bridge.js` is driven by the same **real activity model**:

| Signal | Source |
|---|---|
| `workers` | Every agent on this machine (DSH sessions + Codex / WorkBuddy / Claude Code / ChatGPT probes). Idle agents stay visible but dimmed; whoever works lights up. |
| `calls` | Real tool calls (name / duration / ok), attached to their worker and sorted by time. |
| `load` | Recency-weighted exponential decay, so recent activity keeps a glow. |
| Current task | The busy worker; when nothing is live the centre shows **"last call + tool + duration"** instead of an idle placeholder. |

| Style | How it renders real work |
|---|---|
| **FLOW** (default) | The original upstream stream view; event rate drives the ring and beams |
| **NEBULA** | One cloud per worker; every call spawns a labelled bubble that spirals out and fades |
| **ORBIT** | Central star = focus, other workers are planets with comet tails, every call a satellite |
| **SYNAPSE** | Axons and myelin segments carry depolarisation bands with refractory tails; firing rate follows real `load` |
| **CASCADE** | One channel per worker; each call is a labelled droplet, ripples sized by the real duration |
| **AURORA** | Light bands = workers; thickness and amplitude follow `load`, each call is a travelling knot |

![NEBULA](docs/screenshots/modes/cloud.png)

*NEBULA: the cloud field fills the frame, each cloud labelled with a real agent and its latest call.*

| | |
|---|---|
| ![ORBIT](docs/screenshots/modes/orbital.png) | ![SYNAPSE](docs/screenshots/modes/grid.png) |
| **ORBIT** | **SYNAPSE** |
| ![CASCADE](docs/screenshots/modes/dash.png) | ![AURORA](docs/screenshots/modes/aurora.png) |
| **CASCADE** | **AURORA** |

## Image quality & performance

- **Graded stage light** — themed modes no longer paint flat black; measured background luminance rose from ~5 to 30–48, which is what makes the post FX visible at all
- **Offscreen post pipeline** — bloom (downscale to 26%, upscale, additive), vignette, 3 px scanlines, procedural film grain; vignette/scanlines/grain are pre-rendered into one cached overlay, so compositing costs a single extra `drawImage`
- **Breathing & drift** — bloom intensity breathes slowly; the whole frame drifts ±2 px (disabled with "reduce motion")
- **Adaptive quality `M_QP`** — samples FPS every 0.9 s and steps quality down (floor 0.35), also driving dpr and particle counts
- **Four quality tiers** — `auto · per-machine` / `cinematic · high` (dpr 2.0, `M_QP` cap 1.0) / `standard · balanced` (dpr 1.5, cap 0.8) / `saver · low` (dpr 1.0, cap 0.45)
  - `auto` picks from `hardwareConcurrency` and `deviceMemory`: ≥16 threads and ≥8 GB → cinematic; ≥8 threads → standard; otherwise saver
- **Readable centre** — a dark scrim isolates the readout from the scene; bloom only runs on the cinematic tier so it never smears the centre
- **Cached static layers** — each mode's background is rendered offscreen and cached per mode + size + dpr


## Typography

One stack everywhere: **JetBrains Mono (digits/Latin) → MiSans → HarmonyOS Sans SC → Microsoft YaHei**.

| Tier | Usage | Size | Weight | Color |
|---|---|---|---|---|
| Display | current-task verb, progress headline | 16px | 800 | `#ffffff` |
| Panel title | panel headers | 10px (mini 8.5px) | 800 | `#e8eaee` / `#9aa0aa` |
| Body | list rows, descriptions | 9.5px | 400 | `#b9bec7` |
| Emphasis | verbs, key values | 9.5px | 700 | `#ffffff` |
| Muted | timestamps, units, hints | 9.5px | 400 | `#8d939c` |
| Chart labels | tool distribution, ring cards | 9.5px | 700 | `#e8eaee` |
| Numerals | event rate, counters | 9.5–11px mono | 700 | `#ffffff` |
| Ring | data cards on the band (band-limited) | 9px / 6px | 800 / 500 | white 100% / 90% |

Rule: one size and weight per tier; verbs and values always bold+white; secondary info always muted.

All text (chart labels, counters, event-rate value) is rendered as **DOM**; canvas only draws the bars/heat graphics, so fonts can never drift between the panels and the charts.

> Current version: see [`VERSION`](VERSION) · see [CHANGELOG.md](CHANGELOG.md) for what each release fixes

## Quick start

```powershell
# 1. Node.js 20+ (the only runtime dependency; the server has zero npm packages)
winget install OpenJS.NodeJS.LTS

# 2. Unpack this project and run the installer (writes autostart + starts the server)
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install.ps1

# 3. Install Lively Wallpaper
winget install --id rocksdanister.LivelyWallpaper

# 4. Lively -> Add wallpaper -> URL -> http://127.0.0.1:7788/wall
```

Full prerequisites and troubleshooting: [INSTALL.md](INSTALL.md).

> Moving to another machine, or handing the deployment to **another agent**: see [docs/DEPLOY-AGENT.md](docs/DEPLOY-AGENT.md) — pick a quality tier from real hardware, lay out the local agent gateway chain, then verify step by step.

## Layout

| Path | Purpose |
|---|---|
| `dsh-hud/server.mjs` | Data service: incremental session decoding, SSE, media/external-AI/usage proxies |
| `dsh-hud/bridge.js` | Bridge injected into HALOFLUX: live linking, panels, localization, wallpaper mode |
| `dsh-hud/fix-wallpaper-screen.ps1` | Picks the right screen automatically (iPad/spacedesk first, else primary) |
| `dsh-hud/media.ps1` | System media session (prev/play/next) |
| `dsh-hud/external.ps1` | ChatGPT desktop state via UI Automation |
| `dsh-hud/wall-proj/` | Lively / Wallpaper Engine wallpaper project |
| `dsh-hud/install.ps1` | One-shot installer (autostart + start) |
| `haloflux/` | Original HALOFLUX visuals (untouched; the bridge is injected at runtime) |

## Architecture

```
~/.dsh/sessions/<workspace>/session-*.jsonl.zstd
        │ decoded incrementally every 500 ms (multi-frame zstd)
        ▼
dsh-hud/server.mjs  (127.0.0.1:7788)
        │ SSE /stream · JSON /state /usage /media /external
        ▼
haloflux/lab.html + runtime-injected bridge.js
        │ setParam() / onBeat() drive internal params
        ▼
Lively Wallpaper (WebView2) → desktop wallpaper
```

## Performance (measured on this machine, 3840×2160 / i9-14900KF)

| Scenario | CPU | RAM |
|---|---|---|
| Data service | ≈0.3% of one core | 70–110 MB |
| Wallpaper · idle | ≈2–4% of one core | ≈0.8–1.1 GB |
| Wallpaper · working | ≈30–41% of one core | ≈1.1–1.3 GB |

> Most of the RAM is the Lively/WebView2 baseline (any web wallpaper costs roughly the same).
> Tune `devicePixelRatio`, frame budget and `LOAD` in `bridge.js` to lower it further.

## Author & credits

- **Author**: 竹子Away (ACyCar1o) · [Bilibili](https://space.bilibili.com/8124574) · [GitHub](https://github.com/ACyCar1o)
- **Original visual**: **HALOFLUX** by **Ryder191** (`RYDER CODE / Ms MAIKEBAIs CAT`, Bilibili: **麦克白夫人的猫**)
  - [GitHub](https://github.com/Ryder191/haloflux) · [Bilibili](https://space.bilibili.com/485939159) · [Original demo video](https://www.bilibili.com/video/BV1dhn163E2V)

## License

| Part | License | Commercial use | Requirement |
|---|---|---|---|
| `haloflux/` visual engine | HALOFLUX **PolyForm Noncommercial 1.0.0** | ❌ **strictly forbidden** | keep copyright notice, author and repo link |
| `dsh-hud/` scripts | **MIT** (`LICENSE-MIT`) | allowed (visual part still restricted) | keep copyright/license notice |
| background music | **CC0** by the original author | allowed | none |

**Commercial use includes** (as stated by the original author): use inside or on behalf of a company,
integration into commercial products/services, client or paid work, selling the software or its output
(paid wallpapers, templates, assets, videos), and commercial advertising/promotion. No commercial license is offered.

**Republishing on wallpaper platforms** must keep in the item description:
`Original work: HALOFLUX by Ryder191 (RYDER CODE / Ms MAIKEBAIs CAT)` and
`Source: https://github.com/Ryder191/haloflux`, must not pretend to be original, must not make any profit,
and must ship the `LICENSE`.

**Posting videos/screenshots** (Bilibili, Douyin, YouTube, X, ...) requires the source in the caption/title/description:
`Source: HALOFLUX by Ryder191 - https://github.com/Ryder191/haloflux` (if links are not allowed: `GitHub: Ryder191/haloflux`).

See **[NOTICE.md](NOTICE.md)** and **[LICENSE](LICENSE)** for the full terms.
The on-canvas credit line is hidden by default (`SHOW_CREDIT = true` in `bridge.js` re-enables it); attribution lives in README/NOTICE.

## Related projects

### Runtime dependencies (used directly)

| Project | License | Role |
|---|---|---|
| [Ryder191/haloflux](https://github.com/Ryder191/haloflux) | PolyForm Noncommercial 1.0.0 | Visual engine; `haloflux/` in this repo is its original files, `bridge.js` is injected at runtime |
| [rocksdanister/lively](https://github.com/rocksdanister/lively) | GPL-3.0 | Wallpaper host; mounted/reloaded via `setwp`, using `--system-information` and `--pause-event` |

### Design references (no code reused)

These projects informed product direction and engineering decisions only. No source code from them is included in this
repository; copyrights and licenses remain with their respective authors.

| Project | Reference point |
|---|---|
| [Ke-wood/dsh-haloflux](https://github.com/Ke-wood/dsh-haloflux) | First DSH Web GUI port; proved session-driven visuals work |
| [Michael-ZAG/dsh-haloflux](https://github.com/Michael-ZAG/dsh-haloflux) | HUD layout, phase ring and context arc explorations |
| [b1ub1u/dsh-hud-haloflux-live2](https://github.com/b1ub1u/dsh-hud-haloflux-live2) | Multi-platform screen; its finding that `setwp --file reload` leaks a 2–3.5GB WebView process shaped our restart strategy |
| [caihao373-star/agent-halo](https://github.com/caihao373-star/agent-halo) | Multi-agent monitoring and plan-progress ring, reference for the "Other AI" panel |

> Apart from the runtime dependencies above, this project contains no code from other projects.
