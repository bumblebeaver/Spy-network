# SPY NETWORK

A minimalist Cold War real-time strategy game for two players (or solo against an AI opponent), engineered for landscape tablets and desktop browsers. Built with **zero external image or audio assets**—all war-room graphics are pure vector SVG and all sound effects are synthesised live using the Web Audio API.

---

## Play Now & URLs

### Playing on an Android Tablet (or Any Browser)

Once you have pushed this repository to GitHub and enabled **GitHub Pages**:

- **Live Game URL (GitHub Pages):** [https://bumblebeaver.github.io/Spy-network/](https://bumblebeaver.github.io/Spy-network/)  
  *(Confirmed in GitHub under **Settings → Pages** and under the **Actions → Deploy SPY NETWORK to GitHub Pages** workflow summary.)*
- **Local Development URL:** `http://localhost:3000` *(when running `npm run dev` locally)*
- **Complete Rules Booklet (British English):** [`RULES.md`](./RULES.md)

#### Quick Setup on an Android Tablet
1. Open your live GitHub Pages URL in **Google Chrome** on your Android tablet and hold the tablet in **landscape orientation**.
2. *(Optional — Full-Screen App Mode)* Tap Chrome's **⋮ menu → Add to Home screen** to launch **SPY NETWORK** full-screen without the browser address bar.
3. Enter your **Operative Codename**, then choose:
   - **INTERACTIVE TUTORIAL** — Learn every control at your own pace with the clock paused.
   - **SOLO SIMULATION VS AI** — Jump straight into a live 1v1 match against the AI.
   - **CREATE NETWORK / JOIN NETWORK** — Play a friend on another tablet, phone, or computer anywhere in the world using a 4-letter room code (no account or server required).

---

## How to Play (Quick Guide)

> For full rules, worked examples, and tactical tips in plain British English, read [`RULES.md`](./RULES.md) or tap **Help** inside the game.

1. **Objective:** Command either **Cyan** (left HQ) or **Crimson** (right HQ) across 16 symmetrical global cities. Win by capturing **all enemy cities**, or by controlling **more cities** when the **6:00** clock reaches `00:00` (higher accumulated **Intel** breaks ties).
2. **Deploy Operatives:** Tap any friendly city to select it, then tap a connected neighbouring city along a dotted flight path to send operatives.
3. **Dispatch Strength (`25%` / `50%` / `100%`):** Use the bottom-left toggle to choose how many operatives leave on each tap. Even at `100%`, **1 operative always stays behind** to hold the city.
4. **Earn & Spend Intel (Currency):** Both players start standard matches with **5 Intel**. Each Safe House earns **+1 Intel every 2 seconds** (`+0.5/s`) and **+1 Operative per second** (soft cap 50).
5. **Upgrade Safe Houses (15 Intel):** Tap any controlled **Safe House (Circle)** to open the Upgrade Bar above the bottom controls, then choose:
   - **Intelligence Hub (Hexagon · 15 Intel):** Generates Intel **2x faster** (`+1/s`) and sees **2 hops** through Fog of War.
   - **Black Site (Diamond · 15 Intel):** Defending operatives fight at **1.5x strength**.
6. **Launch Covert Operations (Bottom-Right Bar):**
   - **Surveillance Sweep (10 Intel):** 1 tap—reveals all enemy cities and moving squads for **8 seconds**.
   - **Signal Jam (20 Intel):** Tap button → tap an enemy city to freeze it for **10 seconds**.
   - **Double Agent (25 Intel):** Tap button → tap an enemy city to plant an invisible mole; when your rival next dispatches from that city, **50% defect to your side mid-flight**.

---

## Game Design

### Aesthetic & Touch Ergonomics
- **Cold War Digital War-Room:** Deep charcoal canvas (`#070A0E`), glowing Cyan (`#22D3EE`) and Crimson (`#F43F5E`) vector nodes, dotted flight corridors, and tabular monospace typography (`IBM Plex Mono` paired with `Barlow Condensed` and `Manrope`).
- **Tablet-First Interaction:** Every city node has an invisible circular touch target (`r=40` in the `1000×620` logical viewBox, scaling to `>= 48×48px` on tablet screens), all HUD buttons meet `>= 44–48px` touch targets, and the map locks `touch-action: none` to prevent accidental zooming or scrolling mid-match.
- **Zero External Media:** Zero raster images and zero audio files—instant loads, sharp vectors at any DPI, and self-contained offline-friendly rendering.

### Core Strategic Loop & Balance
- **100% Deterministic Combat (Zero RNG):** Outcomes depend strictly on timing, positioning, and force math—never random dice rolls. Opposing squads crossing the same dotted flight path in opposite directions clash mid-flight **1-to-1**, creating tactical interception windows.
- **Strict Map Symmetry:** Every match seed generates a mirrored 16-city network across the vertical meridian so both players face identical travel distances, corridor options, and neutral garrisons (`5–6` on outer flanks, `6–8` mid-ring, `8–10` on central chokepoints).
- **Information Asymmetry & Economy Tension:** Intel is a shared bottleneck between long-term infrastructure (**Intelligence Hubs** and **Black Sites** at 15 Intel) and immediate disruption (**Sweep**, **Signal Jam**, **Double Agent**). Because distant enemy nodes display as `ENCRYPTED`, scouting and bluffing play a central role.
- **Self-Paced Onboarding:** The built-in 9-step **Interactive Tutorial** pauses the match clock and freezes the AI while the player reads, automatically highlighting exact map nodes and UI controls and waiting for **Next Step** confirmation before advancing.

---

## Technical Architecture

**SPY NETWORK** is a purely client-side React + TypeScript Single-Page Application (SPA) built with Vite and Tailwind CSS. No custom backend server is required for gameplay or multiplayer.

```text
┌────────────────────────────────────────────────────────────────────┐
│                        React UI Shell (src/App.tsx)                │
│  LobbyScreen · WarRoom · TacticalMap (SVG) · CommsSidebar · Help   │
└───────────────┬────────────────────────────────┬───────────────────┘
                │                                │
                ▼                                ▼
┌───────────────────────────────┐  ┌─────────────────────────────────┐
│ Deterministic Game Core       │  │ Serverless P2P Networking       │
│ - mapGenerator.ts (Seeded RNG)│  │ - peerManager.ts (PeerJS CDN)   │
│ - engine.ts (Tick, Combat,    │  │ - Host-Authoritative Snapshots  │
│   Fog of War, Covert Ops)     │  │ - Guest Action Intents          │
│ - ai.ts (Fog-Respecting Bot)  │  │ - Heartbeat & Reconnect Resync  │
│ - tutorial.ts (9-Step FSM)    │  │ - Idempotent Live Chat          │
└───────────────┬───────────────┘  └─────────────────────────────────┘
                │
                ▼
┌───────────────────────────────┐
│ Web Audio API Synthesiser     │
│ - soundEngine.ts (Oscillators │
│   & Filtered Noise FX)        │
└───────────────────────────────┘
```

### Key Subsystems

1. **Host-Authoritative WebRTC Multiplayer (`src/network/peerManager.ts` & `src/App.tsx`)**
   - Uses PeerJS (loaded via CDN in `index.html`) to establish direct browser-to-browser WebRTC DataChannels using clean 4-letter room codes (`spynet-v1-XXXX`).
   - **Host (`cyan`)** runs the master `requestAnimationFrame` simulation loop, validates and applies both local actions and incoming `ACTION_INTENT` packets from the guest, and broadcasts authoritative `STATE_SNAPSHOT` packets at ~20 Hz (plus immediately on discrete actions and match end).
   - **Guest (`crimson`)** sends `ACTION_INTENT` messages and renders the host's authoritative state while triggering synchronised local audio cues from sequence deltas.
   - **Resilience & Rematch:** A 3-second `PING`/`PONG` heartbeat detects dropped WebRTC links and surfaces a one-tap **Reconnect** flow; when a guest reconnects to the same room code, the host immediately resends the live state snapshot. At match end, the host's **REMATCH** button broadcasts a fresh `REMATCH` map seed over the existing open DataChannel.

2. **Deterministic Simulation Engine (`src/game/engine.ts` & `src/game/mapGenerator.ts`)**
   - `createInitialGameState(seed)` uses a Mulberry32 PRNG to place 16 mirrored cities and pick one of 3 symmetrical corridor topologies.
   - `stepGameState(state, dtMs)` performs pure, deterministic updates: operative accrual (`+1/s` up to 50), Intel accrual (`+0.5/s` or `+1.0/s`), squad movement along edge lengths, Double Agent mid-flight splitting at `28%` progress (with mutual collision immunity between the split halves), 1-to-1 opposite-direction squad interceptions, Black Site `1.5×` defence resolution, and victory/tiebreaker checks.
   - `computeVisibility(state, viewer)` computes per-player Fog of War dynamically (owned nodes + 1 hop + 2 hops from owned `intel_hub` nodes, or full visibility during an active `sweepUntil` window).

3. **Fog-of-War AI Opponent (`src/game/ai.ts`)**
   - Evaluates tactical actions on a human-paced cooldown (~1.2s in Solo mode) strictly using `computeVisibility(state, 'crimson')` so the AI never cheats through Fog of War.
   - Scores neutral captures, chokepoint priority, rear-to-front reinforcements, Intelligence Hub / Black Site upgrades, and targeted Signal Jam / Double Agent ops.

4. **Pure SVG Tactical Map (`src/components/TacticalMap.tsx`)**
   - Renders grid lines, animated dotted flight paths, specialization geometries (Circle, Hexagon, Diamond), directional squad chevrons with count badges, expanding sonar/clash/sweep effects, and covert markers (`DA` visible strictly to the planting player).

5. **Synthesised Audio Engine (`src/audio/soundEngine.ts`)**
   - Synthesises every sound effect procedurally via `AudioContext`: sine radar pings, descending submarine sonar thumps on capture, bandpass-filtered white noise for Signal Jam static, square-wave breach chimes, and 3-pulse dit-dah-dit Morse taps on incoming chat messages.

---

## Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) 22+ and `npm`

### Commands
```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server at http://localhost:3000
npm run build    # Build production static bundle into dist/
npm run preview  # Preview the production build locally
npm run lint     # Run TypeScript type checking (tsc --noEmit)
```

---

## Deploying to GitHub Pages

This project includes an automated GitHub Actions workflow at `.github/workflows/deploy.yml`:

1. Push the repository to GitHub (using the AI Studio GitHub sync button or `git push`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Wait ~1 minute for the **Deploy SPY NETWORK to GitHub Pages** workflow under the **Actions** tab to finish, then open the published URL on your Android tablet or computer.

---

## Project Structure

```text
├── README.md                       # Overview, play URLs, game design & architecture
├── RULES.md                        # Complete rules booklet in plain British English
├── LICENSE                         # MIT Licence
├── index.html                      # Entry point, fonts, touch viewport & PeerJS CDN
├── .github/workflows/deploy.yml    # Automated GitHub Pages workflow (Node 22)
└── src/
    ├── App.tsx                     # Root controller (PeerJS sync, AI loop, tutorial FSM)
    ├── index.css                   # Tailwind CSS v4 theme & touch/animation rules
    ├── audio/
    │   └── soundEngine.ts          # Zero-asset Web Audio API sound synthesiser
    ├── game/
    │   ├── types.ts                # Core state interfaces & deterministic constants
    │   ├── mapGenerator.ts         # Seeded symmetrical 16-city network generator
    │   ├── engine.ts               # Simulation tick, combat math, Fog of War & ops
    │   ├── ai.ts                   # Fog-of-War-respecting strategic AI opponent
    │   └── tutorial.ts             # 9-step self-paced interactive tutorial definitions
    ├── network/
    │   └── peerManager.ts          # Serverless PeerJS WebRTC manager & reconnection
    └── components/
        ├── LobbyScreen.tsx         # Start screen, 4-letter room creation & joining
        ├── WarRoom.tsx             # Full-viewport tablet war-room layout & HUD
        ├── TacticalMap.tsx         # Pure SVG interactive map, nodes & flight paths
        ├── CommsSidebar.tsx        # Collapsible clock, wiretap log & PeerJS chat
        ├── HelpModal.tsx           # In-game Field Manual reference
        └── VictoryOverlay.tsx      # Match debrief & host-driven rematch flow
```

---

## Licence

Released under the [MIT License](./LICENSE).
