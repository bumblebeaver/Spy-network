# SPY NETWORK

A sleek, minimalist Cold War real-time strategy game for two players (or solo against a smart AI opponent), designed for landscape tablets and desktop browsers. Built with zero external image or audio assets—all tactical vectors are pure SVG and all Cold War sound effects are synthesised live via the Web Audio API.

> **New to the war room?** Read the complete plain British English [Official Rules Booklet (`RULES.md`)](./RULES.md) or launch the built-in self-paced **Interactive Tutorial** from the start menu.

---

## Features

- **Serverless 2-Player Multiplayer (PeerJS WebRTC):** Create a 4-letter room code and play directly peer-to-peer across countries with no backend server or sign-up required. Includes host-authoritative simulation, live connection monitoring with reconnection support, and one-tap host-driven rematches on fresh symmetrical maps.
- **Solo Simulation vs AI:** Play immediately against a Fog-of-War-respecting AI opponent that expands, reinforces, fortifies chokepoints, and runs covert operations.
- **Deterministic Real-Time Strategy (Zero RNG):**
  - 16 symmetrical global city nodes connected by dotted flight paths.
  - **Safe Houses (Circle)** upgradeable for 15 Intel into **Intelligence Hubs (Hexagon: 2x Intel & 2-hop vision)** or **Black Sites (Diamond: 1.5x defence)**.
  - **1-to-1 Mid-Flight Interceptions** when opposing squads clash on the same flight path.
  - **Fog of War** masking distant sectors as `ENCRYPTED` until scouted.
- **Covert Operations Bar:** Deploy **Surveillance Sweep (10 Intel)**, **Signal Jam (20 Intel)**, and invisible **Double Agents (25 Intel)** that flip 50% of an opponent's next dispatch mid-flight.
- **Encrypted Comms Sidebar:** Collapsible right-hand war-room panel featuring the 6-minute operation clock, city control bar, Intel counter, tactical wiretap log, and live PeerJS text chat with unread notifications.
- **Interactive Tutorial & In-Game Field Manual:** Self-paced 9-step guided training mode plus a beginner-friendly Help modal accessible at any time.
- **Zero-Asset Web Audio & Touch Polish:** Synthesised radar pings, sonar thumps, static buzzes, and Morse-code chat taps, paired with `>= 48x48px` tablet touch targets and gesture-scroll protection.

---

## Quick Start (Local Development)

### Prerequisites
- [Node.js](https://nodejs.org/) 20+ and `npm`

### Install & Run
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Scripts
- `npm run dev` — Start the Vite development server on port 3000.
- `npm run build` — Build the production bundle into `dist/`.
- `npm run preview` — Preview the production build locally.
- `npm run lint` — Run TypeScript type-checking (`tsc --noEmit`).

---

## Publishing to GitHub & GitHub Pages

This repository is ready to publish directly to GitHub and host for free on **GitHub Pages** (since multiplayer runs completely serverless over WebRTC PeerJS):

1. **Push this project to a GitHub repository** (either using the AI Studio GitHub button or via `git push`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) will automatically build and publish your game whenever you push to `main`.

---

## Project Structure

```text
├── RULES.md                        # Complete rules booklet (British English)
├── README.md                       # Project documentation & setup guide
├── LICENSE                         # MIT Licence
├── index.html                      # App entry point, fonts, and PeerJS CDN
├── .github/workflows/deploy.yml    # Automated GitHub Pages deployment workflow
└── src/
    ├── App.tsx                     # Main controller (PeerJS sync, AI loop, tutorial state)
    ├── audio/
    │   └── soundEngine.ts          # Pure Web Audio API Cold War sound synthesiser
    ├── game/
    │   ├── types.ts                # Core data structures & deterministic constants
    │   ├── mapGenerator.ts         # Seeded symmetrical 16-city network generator
    │   ├── engine.ts               # Deterministic simulation, Fog of War, combat & ops
    │   ├── ai.ts                   # Fog-of-War-respecting strategic AI opponent
    │   └── tutorial.ts             # 9-step self-paced interactive tutorial definitions
    ├── network/
    │   └── peerManager.ts          # Serverless PeerJS WebRTC manager & reconnection
    └── components/
        ├── LobbyScreen.tsx         # Start menu, 4-letter room creation/joining
        ├── WarRoom.tsx             # Full-viewport tablet war-room layout & HUD
        ├── TacticalMap.tsx         # Pure SVG interactive map, nodes & flight paths
        ├── CommsSidebar.tsx        # Collapsible timer, wiretap log & PeerJS chat
        ├── HelpModal.tsx           # In-game Field Manual reference
        └── VictoryOverlay.tsx      # Match debrief & host-driven rematch flow
```

---

## Licence

Released under the [MIT License](./LICENSE).
