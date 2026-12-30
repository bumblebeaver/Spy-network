# SPY NETWORK: Agent X — Official Rules Booklet

Welcome to **SPY NETWORK**, a turn-based Cold War hidden-movement strategy game inspired by classic *Scotland Yard / Agent X* cat-and-mouse manhunts. There is **no currency**, **no shopping or upgrading**, and **no frantic real-time timer**—just pure deduction, bluffing, and tactical positioning.

---

## 1. The Aim of the Game

One player commands **The Hunters** (3 visible field agents in Cyan) while the other plays **Agent X** (a single hidden rogue spy in Crimson) across an 18-city Cold War European transit map.

- **The Hunters win** if any Hunter lands directly on **Agent X's** current city, or if the Hunters block every single exit so Agent X has no legal move left.
- **Agent X wins** by evading capture through the end of **Turn 20**.

---

## 2. Game Modes

- **Play as The Hunters (vs AI):** Command Agents Alpha, Bravo, and Charlie to track down a clever AI Agent X.
- **Play as Agent X (vs AI):** Slip through the cracks and outsmart 3 AI Hunters who deduce your possible hideouts strictly from your public Travel Log.
- **2-Player Network Match (WebRTC Peer-to-Peer):** Choose whether to host as **Hunters** or **Agent X**, tap **CREATE NETWORK** to generate a 4-letter room code, and send it to a friend. At match end, you can rematch immediately or **Swap Sides** without disconnecting.
- **Interactive Tutorial:** A calm, self-paced 6-step guided mission that lets you practise moving Hunters, running a Radar Scan, and toggling Possible Zones before playing a full match.

---

## 3. Components on the War-Room Board

### A. 18 Global Cities & 3 Transit Lines
Cities (London, Paris, Berlin, Prague, Vienna, Rome, Moscow, Istanbul, and more) are connected by three colour-coded transit networks. **Travel is unlimited**—there are no tickets or currency to buy.

| Line Style | Transit Type | Role on the Map |
| :--- | :--- | :--- |
| **Dotted Green** | **Local Road** | Short hops connecting neighbouring cities. |
| **Dashed Amber** | **Express Rail** | Medium cross-region express corridors. |
| **Curved Purple** | **Covert Flight** | Long-range air links between major hubs (marked with a purple centre dot). |

### B. The Pieces
- **The Hunters (`A`, `B`, `C` — Classic Cyan Spy Icons):** Always visible on the map with their corner agent badge (`A`, `B`, or `C`). Two Hunters may never occupy the exact same city, forcing you to spread out into a net.
- **Agent X (Pulsing Crimson `X` Target Emblem):** Completely hidden from the Hunters on most turns! Agent X's own screen displays a dramatic pulsing crimson `X` beacon and recent trail, while Hunters see a flashing **`X · SEEN T#`** radar lock whenever Agent X surfaces on a Reveal Turn.

### C. Condensed Top Bar & Tactical Hint Button
To keep the map as large as possible, all essential information fits cleanly into a single top bar and a single bottom bar:
- **Top Bar:** Shows the turn counter, next Radar Reveal turn, active turn status, Agent X's **Last Sighting & Trail** (for example: `VIENNA (T3) → FLIGHT → ROAD`), and the **Possible Zones** deduction toggle.
- **Hint Button (Bottom Bar):** Tap **Hint** on your turn to see a recommended tactical move highlighted on the map with a plain-English explanation—plus a one-tap **Play Move** button to carry it out immediately.

---

## 4. How a Turn Plays Out

Each match lasts up to **20 turns**, alternating cleanly:

1. **Agent X Moves First:**
   - Agent X taps any glowing connected city not occupied by a Hunter.
   - The Hunters do **not** see which city Agent X moved to—they only see **which transit type** was used (`ROAD`, `RAIL`, or `FLIGHT`) added to the Travel Log.
2. **Radar Reveal Check (Turns 3, 7, 11, 15, and 19):**
   - On these five turns, Agent X's exact location flashes on radar for the Hunters with a pulsing crimson `SEEN T#` marker!
   - On the very next turn, Agent X vanishes into hiding again—leaving the Hunters to follow the transit clues from that sighting.
3. **The Hunters Move Next:**
   - Move Agents **A**, **B**, and **C** one step each along any connected Road, Rail, or Flight line.
   - The game automatically selects your next unmoved Agent (or you can tap any unmoved Agent button at the bottom left—or tap their city on the map—to move them in any order).
   - If any Hunter lands on Agent X's hidden city, the match ends immediately in a **Hunter Victory**!

---

## 5. Tactical Tools (Fixed Uses — Zero Currency)

Each side starts with a small set of signature Cold War tools displayed directly on the bottom bar:

### Hunters' Tool
- **Radar Scan (2 uses per match):** Tap **Radar Scan** before moving on your turn. It sweeps around Alpha, Bravo, and Charlie and immediately tells you whether Agent X is hiding **1 hop away** from one of your Agents—without using up your turn!

### Agent X's Gadgets
- **Blackout (3 uses per match):** Tap **Blackout** to arm it before picking your destination city. Your move is recorded as **`????`** in the Travel Log instead of Road, Rail, or Flight—blinding the Hunters' deduction.
- **Double Move (2 uses per match):** Tap **Double Move** to arm it before moving to take **two consecutive moves in a single turn**. Particularly devastating right after a Radar Reveal turn so you vanish two cities away before the Hunters can react!

---

## 6. Travel Log, Live Chat & Audio Cues

Tap **Log & Chat** in the top bar to show or hide the right-hand sidebar:
- **20-Turn Reveal Tracker:** Shows all 20 turns with Radar Reveal turns highlighted in crimson.
- **Full Travel Log:** Complete history of Agent X's transit modes and sightings.
- **Encrypted Chat:** Live peer-to-peer text chat in 2-player matches (with unread notifications when collapsed).

### Synthesised Cold War Audio (Mute Toggle in Top Bar)
- **Radar Ping:** Selecting an Agent or clearing a Radar Scan.
- **Tactical Blip:** Moving an Agent across the transit map.
- **Deep Sonar Thump:** Radar Reveal sighting or Agent X capture.
- **Static Buzz:** Agent X activating a Blackout.
- **Breach Chime:** Agent X engaging a Double Move.
- **Morse-Code Tap:** Incoming chat message in a 2-player match.
