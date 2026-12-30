# SPY NETWORK — Agent X Edition

A minimalist, turn-based Cold War hidden-movement strategy game inspired by *Scotland Yard / Agent X*, built for landscape tablets and desktop browsers. Features **zero currency**, **zero upgrades**, and **zero external image or audio assets**—all tactical vectors are pure SVG and all Cold War sound effects are synthesised live via the Web Audio API.

---

## Play Now & URLs

- **Live Game URL (GitHub Pages):** [https://bumblebeaver.github.io/Spy-network/](https://bumblebeaver.github.io/Spy-network/)
- **Local Development URL:** `http://localhost:3000` *(when running `npm run dev` locally)*
- **Official Rules Booklet (British English):** [`RULES.md`](./RULES.md)

### Playing on an Android Tablet
1. Open [https://bumblebeaver.github.io/Spy-network/](https://bumblebeaver.github.io/Spy-network/) directly in **Google Chrome's address bar** on your Android tablet and hold the tablet in **landscape orientation**.
2. *(Optional — Full-Screen App Mode)* Tap Chrome's **⋮ menu → Add to Home screen** to launch **SPY NETWORK** full-screen without the browser toolbar.
3. Choose **INTERACTIVE TUTORIAL**, **PLAY AS THE HUNTERS (VS AI)**, **PLAY AS AGENT X (VS AI)**, or **CREATE / JOIN NETWORK** for 2-player peer-to-peer multiplayer using a 4-letter room code.

---

## How to Play (Quick Guide)

> For full rules in plain British English, read [`RULES.md`](./RULES.md) or tap **Help** inside the game.

1. **Two Asymmetric Sides:**
   - **The Hunters (3 Classic Cyan Spy Agents: A, B, C)** move all 3 Agents each turn to land on Agent X—or block every exit.
   - **Agent X (Hidden Pulsing Crimson X Emblem)** moves secretly 1 city per turn and wins by evading capture through **Turn 20**.
2. **Unlimited Transit (No Currency):** Cities are joined by **Road** (dotted green), **Rail** (dashed amber), and **Flight** (curved purple). Tap any glowing destination city to move—zero tickets or currency to buy.
3. **Clues & Radar Reveals:** After every move Agent X makes, the top bar reveals *which transit type* they took. On **Turns 3, 7, 11, 15, and 19**, Agent X's exact city flashes on radar (`X · SEEN T#`)!
4. **Deduction, Hints & Tactical Tools:**
   - **Tactical Hint:** Tap **Hint** on the bottom bar for a recommended move highlighted on the board with a plain-English reason and a one-tap **Play Move** button.
   - **Possible Zones (Hunters):** Optional 1-tap overlay highlighting every city Agent X could mathematically occupy based on the Travel Log.
   - **Radar Scan (Hunters · 2 uses):** Free proximity check revealing whether Agent X is 1 hop from Alpha, Bravo, or Charlie.
   - **Blackout (Agent X · 3 uses):** Masks your transit mode as `????` in the Travel Log.
   - **Double Move (Agent X · 2 uses):** Take two moves in one turn to break through a tightening net.

---

## Game Design

### Core Philosophy
- **Pure Deduction Over Resource Management:** Removing currency, timers, and build queues puts 100% of attention on spatial deduction, bluffing, and reading the transit map—ideal for relaxed, thoughtful play on a tablet.
- **Full-Screen 2-Bar War Room:** All essential controls (turn counter, trail, Possible Zones, agents, Hint, and tactical tools) are condensed into a single top bar and a single bottom bar while the SVG board dynamically projects across 100% of screen width and height.
- **Symmetric Clarity, Asymmetric Tension:** Every pair of cities shares at most one transit line, meaning every move is a crisp single tap with no confirmation dialogs, while distinct line styles (dotted green Road, dashed amber Rail, curved purple Flight) keep all three networks readable simultaneously.
- **Cold War War-Room Craft:** Deep charcoal canvas (`#070A0E`), glowing cyan Spy icons and pulsing crimson Agent X marker, `>= 44×44px` tablet touch targets, and procedurally synthesised Cold War audio cues.

---

## Technical Architecture

**SPY NETWORK** is a client-side React + TypeScript Single-Page Application built with Vite and Tailwind CSS. Multiplayer runs completely serverless over WebRTC.

```text
┌────────────────────────────────────────────────────────────────────┐
│                       React UI Shell (src/App.tsx)                 │
│  LobbyScreen · WarRoom · TacticalMap (SVG) · CommsSidebar · Help   │
└───────────────┬────────────────────────────────┬───────────────────┘
                │                                │
                ▼                                ▼
┌───────────────────────────────┐  ┌─────────────────────────────────┐
│ Turn-Based Manhunt Core       │  │ Serverless P2P Networking       │
│ - mapGenerator.ts (18 cities, │  │ - peerManager.ts (PeerJS CDN)   │
│   50 Road/Rail/Flight routes) │  │ - Host-Authoritative Turn Sync  │
│ - engine.ts (Turn FSM, Reveal │  │ - Guest Action Intents          │
│   Schedule, Deduction Solver) │  │ - Swap-Sides Rematch & Chat     │
│ - ai.ts (Agent X & Hunter AI) │  │ - Heartbeat & Reconnect Resync  │
│ - tutorial.ts (6-Step Guide)  │  └─────────────────────────────────┘
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│ Web Audio API Synthesiser     │
│ - soundEngine.ts (Oscillators │
│   & Filtered Noise FX)        │
└───────────────────────────────┘
```

### Key Subsystems

1. **Deduction Engine (`computePossibleAgentXCities` in `src/game/engine.ts`)**
   - Replays every `TravelLogEntry` since `lastRevealedCityId`, expanding candidate sets strictly along matching `road`, `rail`, or `flight` edges (or all edges on `blackout`), and pruning Hunter-occupied cities.
   - Powers both the **Hunter AI** (so the AI never cheats through hidden movement) and the player's optional **Possible Zones** overlay.
2. **Asymmetric AI (`src/game/ai.ts`)**
   - **Agent X AI:** Uses BFS shortest-path distances from all 3 Hunters to maximise escape distance and node connectivity, timing **Blackouts** after reveal turns and **Double Moves** when boxed in.
   - **Hunter AI:** Spreads Alpha, Bravo, and Charlie across distinct candidate cities from `computePossibleAgentXCities` to form a pincer net, firing **Radar Scan** when the trail cools.
3. **Serverless PeerJS Multiplayer (`src/network/peerManager.ts`)**
   - Connects two browsers via 4-letter room codes (`spynet-v1-XXXX`). Host selects Hunters or Agent X, runs authoritative turn validation, broadcasts state snapshots, supports role-swapping rematches, and provides heartbeat drop detection + reconnection.
4. **Pure SVG Map & Web Audio (`src/components/TacticalMap.tsx`, `src/audio/soundEngine.ts`)**
   - Curved quadratic Bézier arcs for Covert Flights keep long-range routes separated from straight Road/Rail lines; all sound effects are generated live via `AudioContext`.

---

## Local Development

```bash
npm install --legacy-peer-deps   # Install dependencies
npm run dev                      # Start Vite dev server at http://localhost:3000
npm run build                    # Build production static bundle into dist/
npm run lint                     # Run TypeScript type checking (tsc --noEmit)
```

---

## Licence

Released under the [MIT License](./LICENSE).
