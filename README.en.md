# AGENT TERMINAL — live desktop HUD for every agent on this machine

[中文](README.md) | **English**

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-%E2%89%A522-339933)
![License](https://img.shields.io/badge/license-PolyForm%20NC%20%2B%20MIT-lightgrey)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4)

Wires the real runtime data of **every agent on this machine** into one persistent desktop wallpaper:
DSH sessions, Codex, WorkBuddy, Claude Code, Kimi Code, GitHub Copilot, Grok Build, ZCode and Pi share a single
worker pool — whoever is working is whoever gets shown. Tool calls, durations, failures and event rates all come
from real logs. **There is no decorative fake animation.**

The visual engine is [HALOFLUX](https://github.com/Ryder191/haloflux), mounted as a
[Lively Wallpaper](https://github.com/rocksdanister/lively) desktop wallpaper.

> ⚠️ HALOFLUX is licensed under **PolyForm Noncommercial** — **personal, non-commercial use only**. See [NOTICE.md](NOTICE.md).

> **Source & credits**: this repository is a re-publication and further development of **[dsh-hud-haloflux](https://github.com/ACyCar1o/dsh-hud-haloflux)** by **竹子Away (ACyCar1o)** on top of **[HALOFLUX](https://github.com/Ryder191/haloflux)** by **Ryder191**.
> Licensing is carried over unchanged: `dsh-hud/` is MIT (`LICENSE-MIT`), `haloflux/` is PolyForm Noncommercial 1.0.0 (`LICENSE`). Upstream credits and `NOTICE.md` are kept intact.

![NEBULA](docs/screenshots/modes/cloud.png)

*NEBULA: every agent is its own emission nebula; the bright points inside are that agent's real tool calls.*

---

## 1. The six styles

| Style | Metaphor | Real-data mapping |
|---|---|---|
| **FLOW** (default) | The original HALOFLUX ring | Event rate → ring speed; every tool call → one real beam burst; errors → denser flashes |
| **NEBULA** | Emission nebula with dust lanes and a stellar core | One cloud per agent; embedded protostars are its calls (spiralling out by real timestamp); a new call fires a bipolar jet + shockwave |
| **ORBIT** | Independent star systems | One star per agent; its calls are moons around **that** star, sized by real duration; failed calls get a red ring |
| **SYNAPSE** | A single neuron (soma / dendrites / axon / terminals) | One **independent** neuron per agent; synaptic boutons at the axon terminal are its calls; spikes fire only from a live tool or a call younger than 4.5 s |
| **CASCADE** | Perspective floor, channels and basins | One channel per agent; droplets are calls (phase from the real timestamp); the landing ripple is driven by that call's real age |
| **AURORA** | Layered curtains above a horizon | One ribbon per agent (thickness/amplitude from real load); knots are its calls; a new call ignites the whole ribbon once |

| | |
|---|---|
| ![ORBIT](docs/screenshots/modes/orbital.png) | ![SYNAPSE](docs/screenshots/modes/grid.png) |
| **ORBIT** | **SYNAPSE** |
| ![CASCADE](docs/screenshots/modes/dash.png) | ![AURORA](docs/screenshots/modes/aurora.png) |
| **CASCADE** | **AURORA** |

> The five style screenshots above are rendered with **sample data** to show layout and styling; at runtime they show your own agents and their real calls.

### Three rules the renderer never breaks

1. **Agents are never connected to each other.** No line, orbit or field runs between two agents — each one is its own cloud / system / neuron / channel / ribbon.
2. **Only real relationships are drawn.** The single link type is "agent → its own tasks and tool calls"; labels carry the actual tool name and duration.
3. **No timer pretends to be work.** Idle means calm (only recency decay). Jets, flashes, ripples and spikes happen only when a real call arrives.

---

## 2. Per-style presets and parameters

In the settings console (top-right **设置**), **presets** and **style parameters** apply to the current style only and
switch automatically when you change style:

| Style | Presets | Parameters |
|---|---|---|
| FLOW | plain / standard / rich | beam, ring speed, haze & particles, runner density |
| NEBULA | thin / standard / deep field | cloud scale, protostar lifetime, dust density, drift |
| ORBIT | compact / standard / grand | system scale, inclination, comet tail, moon count, orbital speed |
| SYNAPSE | resting / standard / high-frequency | dendrite count, conduction speed, myelin segments, spike intensity |
| CASCADE | trickle / standard / storm | channels (3–9), droplet density, ripple, channel width |
| AURORA | veil / standard / storm | ribbons (3–8), thickness, amplitude, knot density, flow speed |

**Post processing** (shared): bloom, vignette, film grain, scanlines, readout scrim, camera drift.
Defaults are the shipped look (bloom 0.12, scrim 0.9, drift 1, vignette/grain/scan 0) — raise the last three for a filmic build.

Everything applies live, persists to `localStorage`, and one button restores factory values.

> The console is rendered at `z-index:900` (its button at 901), so it always floats above the player, external-AI and
> usage panels — it can no longer be covered by another layer.

### Background & panels (customisable, unified)

The settings console has a **BACKGROUND** section that makes the whole scene and the bottom info panels one colour world:

| Control | Options | Effect |
|---|---|---|
| Background mode | ink / **follow accent** / tint / void | the scene base; "follow accent" dyes the whole background with the accent |
| Background strength | 0–1 slider | how far the background is tinted |
| Panel style | glass / solid / line | the bottom DOM panels' finish, matched to the scene |

- Changing the accent now propagates to **background + panels + all six styles** at once (`applyTheme()` runs at boot, after the panels are built, and on every mode switch).
- The bottom panels are no longer detached black boxes: same-family border, a thin accent hairline on top, optional backdrop blur.
- Background changes rebuild the cached scene layer, so edits are live.

---

## 3. Clarity and performance

- **Resolution is never traded for frames**: the canvas renders at native dpr, capped per tier (cinematic 3.0 / standard 2.0 / saver 1.5). Adaptive quality `M_QP` cuts particle counts and detail only — **text stays sharp**.
- **Labels scale with canvas width** (`LBL`, 1.0–1.7), so a 4K wallpaper is as legible as 1080p.
- **Floating labels sit on a dark scrim**, so they never fight the glow behind them.
- **Cached static layers**: each style's background is rendered offscreen and cached per mode + size + dpr + accent + style params.
- **Post buffers are allocated only when used**: vignette/grain/scanlines off means those full-screen canvases are never created.

| Tier | dpr cap | `M_QP` cap | Auto rule |
|---|---|---|---|
| auto · per machine | follows the three below | — | ≥16 threads and ≥8 GB → cinematic; ≥8 threads → standard; else saver |
| cinematic · high | 3.0 | 1.0 | — |
| standard · balanced | 2.0 | 0.8 | — |
| saver · low | 1.5 | 0.45 | — |

`M_QP` samples FPS every 0.9 s: below 24 fps it drops 0.18, below 38 fps 0.06, above 52 fps it recovers 0.08; floor 0.35.

Baseline measured by the upstream project (3840×2160 / i9-14900KF):

| Scene | CPU (single core) | Memory |
|---|---|---|
| `server.mjs` | ≈0.3% | 70–110 MB |
| Wallpaper · idle | ≈2–4% | ≈0.8–1.1 GB |
| Wallpaper · working | ≈30–41% | ≈1.1–1.3 GB |

---

## 4. States are measured, not guessed

Probes only read local logs, and **silence means idle**: an agent that is really thinking or executing keeps writing,
so more than 8 s without a write is reported as idle — no more "still thinking" when it is waiting for you.

| State | Condition |
|---|---|
| working / thinking / writing | a write within the last 8 s and the last event matches |
| idle | 8–45 s without a write, or the turn already ended |
| not running | nothing written in the last 30 min |
| not installed | the data directory does not exist |

Probe paths per agent, and how to enumerate every agent on a new machine, are in [docs/DEPLOY-AGENT.md](docs/DEPLOY-AGENT.md).

---

## 5. Quick start

```powershell
# 1. Node.js 22+ (the server has zero third-party dependencies)
winget install OpenJS.NodeJS.LTS

# 2. Unpack, then run the installer (writes the logon entry and starts the service)
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install.ps1

# 3. Lively Wallpaper
winget install --id rocksdanister.LivelyWallpaper

# 4. Lively -> Add wallpaper -> URL -> http://127.0.0.1:7788/wall
```

Full prerequisites and troubleshooting: [INSTALL.md](INSTALL.md).

> Moving to another machine, or handing the deployment to **another agent**: see [docs/DEPLOY-AGENT.md](docs/DEPLOY-AGENT.md).

### Codex Hooks (optional, faster reaction)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File dsh-hud\install-codex-hooks.ps1
```

Covers `UserPromptSubmit / PreModelRequest / PostModelRequest / PreToolUse / PostToolUse / PermissionRequest / Stop / Interrupt`;
chain: Codex Hook → `dsh-hud\codex-hook.mjs` (exits in <1 s) → `POST /hook`. Only event and tool names are forwarded —
never prompts, code, or tool input/output.

---

## 6. ⚠️ Process-management conflict with DSH

On Windows DSH puts **the whole process tree of every command** into a `KILL_ON_JOB_CLOSE` job:

- persistent processes started from a command (Lively, the data service, the daemon) land in that job and get killed when it closes → **the wallpaper disappears**
- a persistent process that never exits keeps the job non-empty → **that command never returns**
- a stuck command makes DSH's update "task drain" check time out after 10 s

So this project **never starts persistent processes from a DSH command**: the logon entry starts them, hosted by
`conhost.exe --headless` (verified zero windows). Restore the wallpaper with `dsh-hud\recover-wallpaper.cmd`;
maintain the stack with `dsh-hud\stack.ps1`.

---

## 7. Architecture

```
~/.dsh/sessions/<ws>/session-*.jsonl.zstd      ~/.codex · ~/.workbuddy · ~/.claude · ~/.kimi-code
        │ incremental zstd decode every 500ms    ~/.copilot · ~/.grok · ~/.zcode · ~/.pi (read-only probes)
        └───────────────────────┬──────────────────────────────┘
                                ▼
                  dsh-hud/server.mjs  (127.0.0.1:7788)
                                │ SSE /stream · JSON /state /usage /media /external /hardware · POST /hook
                                ▼
                  haloflux/lab.html + bridge.js injected at runtime
                                │ six data-driven canvas styles + DOM panels
                                ▼
                  Lively Wallpaper (WebView2) → desktop
```

---

## 8. Privacy

- Reads local data only: `~/.dsh/sessions`, `~/.dsh/storages/cost-meter`, each agent's session directory, the system media session, the ChatGPT desktop UI (UI Automation)
- The service listens on `127.0.0.1` only and uploads nothing
- **Never reads** credentials, cookies or passwords
- Absolute paths on the panels are truncated to their last two segments, so screenshots are safe to share

---

## 9. License

| Part | License | Commercial use | Requirement |
|---|---|---|---|
| Visual engine `haloflux/` | HALOFLUX **PolyForm Noncommercial 1.0.0** | ❌ prohibited | Keep the copyright notice, credit the author and link the repo |
| Integration scripts `dsh-hud/` | **MIT** (`LICENSE-MIT`) | ✅ allowed (visual part still bound by the row above) | Keep copyright and license notices |
| Background music `haloflux/audio/` | **CC0** | ✅ | none |
| Your data | stays local | — | no credentials are read, nothing is uploaded |

When redistributing to wallpaper platforms (Steam Workshop / Wallpaper Engine / Lively), the item description must state:

```
Original work: HALOFLUX by Ryder191 (RYDER CODE / Ms MAIKEBAIs CAT)
Source: https://github.com/Ryder191/haloflux
```

See **[NOTICE.md](NOTICE.md)** and **[LICENSE](LICENSE)** for the full terms.

> Current version: [`VERSION`](VERSION) · what changed per release: [CHANGELOG.md](CHANGELOG.md)
