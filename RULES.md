# SPY NETWORK — Official Rules Booklet

Welcome to **SPY NETWORK**, a real-time Cold War strategy game for two players (or solo against an AI opponent). This booklet explains the aim of the game, every component on the war-room screen, and how to win, written in plain British English.

---

## 1. The Aim of the Game

You direct an intelligence network—either **Cyan** (Host / Player 1) or **Crimson** (Guest / Player 2 / AI)—across a global map of **16 connected cities**.

You win the match in one of two ways:

1. **Total Domination:** Capture every enemy-controlled city on the map.
2. **Operation Clock Expiry (6:00):** If both networks still hold cities when the 6-minute timer reaches `00:00`, the player controlling **more total cities** wins.
   - **Tiebreaker:** If both players hold the exact same number of cities when time expires, the player with more accumulated **Intel** wins. If Intel is also identical, the match ends in a stalemate.

---

## 2. Game Modes

- **2-Player Network Match (WebRTC Peer-to-Peer):** One player selects **CREATE NETWORK** to generate a 4-letter room code and shares it with a friend. The friend enters that code and selects **JOIN NETWORK**. No accounts or backend servers are needed. When the match ends, the Host can tap **REMATCH** to generate a fresh symmetrical map without disconnecting.
- **Solo Simulation vs AI:** Start immediately against a strategic AI opponent that obeys the same Fog of War and resource rules as you.
- **Interactive Tutorial:** A calm, self-paced 9-step walkthrough where the clock stays paused while you read and practise every control.
- **In-Game Help (Field Manual):** Tap **Help** at the top of the screen at any time for a quick reference. In Solo and Tutorial modes, opening Help automatically pauses the clock.

---

## 3. The War-Room Map & Components

### A. Cities (16 Symmetrical Nodes)
Each match generates a fair, mirrored layout of 16 global cities (such as London, Berlin, Tokyo, Cairo, Vienna, and Havana):

- **2 Headquarters (HQ):** Each player begins with 1 HQ city on opposite sides of the map, marked with a faint dashed outer ring and an `HQ` tag. Each HQ starts with **15 Operatives**.
- **14 Neutral Cities (Grey):** Unclaimed cities guarded by small neutral garrisons (**5 to 10 Operatives**). Central chokepoint cities carry slightly stronger garrisons (**8 to 10 Operatives**), mirrored identically for both players.

### B. Dotted Flight Paths
Dotted lines connect neighbouring cities. Operatives can only travel directly between cities joined by a dotted flight path. When you tap one of your cities to select it, every connected flight path illuminates to show your valid destinations.

### C. Moving Squads
When you dispatch operatives, they travel along the dotted line as a glowing directional chevron in your network's colour, carrying a number badge showing how many operatives are in that squad.

---

## 4. Resources: Operatives & Intel

There are two resources to manage throughout an operation:

### 1. Operatives (City Personnel)
- Shown as the **number inside each city**.
- Used to capture neutral or enemy cities and defend your own.
- Every controlled city automatically recruits **+1 Operative per second**, up to a natural soft cap of **50 Operatives**. (You can still send reinforcements above 50, though natural recruitment pauses until the count drops below 50.)

### 2. Intel (Your Strategic Currency)
- Displayed in the top-right **Encrypted Comms** sidebar (or in the bottom bar if the sidebar is collapsed), alongside your live income rate (for example, `+2.5/s`).
- **Starting Balance:** Both players begin every standard match with **5 Intel**.
- **How You Earn Intel:**
  - Every controlled **Safe House** or **Black Site** generates **+1 Intel every 2 seconds** (`+0.5/s`).
  - Every controlled **Intelligence Hub** generates **+1 Intel every 1 second** (`+1.0/s` — double speed).
- **What Intel Buys:** City Upgrades (**15 Intel**) and Covert Operations (**10 to 25 Intel**).

---

## 5. Moving Operatives & Dispatch Strength

### How to Deploy Operatives
1. **Tap any friendly city** (your colour) to select it.
2. **Tap any connected neighbouring city** to send operatives along the dotted flight path.
   - Tapping a **neutral or enemy neighbour** launches an assault.
   - Tapping a **friendly neighbour** sends reinforcements to strengthen that city.

### Dispatch Strength Levels (`25%` / `50%` / `100%`)
The segmented toggle in the **bottom-left corner** sets what share of a city's operatives are sent each time you tap a destination. **At least 1 operative always remains behind** so you never accidentally abandon a city.

| Strength | Share Sent | Example (from a city with 20 Operatives) | Best Used For |
| :--- | :--- | :--- | :--- |
| **25%** | One quarter | Sends **5**, leaves **15** | Light probes or grabbing weak neutral cities while keeping strong home defence. |
| **50%** | One half | Sends **10**, leaves **10** | Balanced expansion and steady front-line reinforcement. |
| **100%** | All except 1 | Sends **19**, leaves **1** | All-out assaults or rapidly moving rear troops up to the front line. |

*Keyboard shortcuts (if using a keyboard): press `1` for 25%, `2` for 50%, `3` for 100%, and `Esc` to deselect or cancel targeting.*

---

## 6. City Specialisations (Upgrades)

Every city begins as a **Safe House (Circle)** for free. Once you have **15 Intel**, you can specialise any controlled Safe House permanently (until captured):

### How to Upgrade a Safe House
1. Ensure you have at least **15 Intel**.
2. **Tap any friendly Circle city (Safe House)** on the map to select it.
3. An **Upgrade Bar** appears just above the bottom controls. Tap either **Intel Hub · 15** or **Black Site · 15**.

### The Three City Types

| Shape | Name | Cost | Effect |
| :--- | :--- | :--- | :--- |
| **Circle** | **Safe House** | Free (default) | `+1 Operative/sec` (up to 50) and `+1 Intel every 2 seconds`. |
| **Hexagon (`2X`)** | **Intelligence Hub** | 15 Intel | Generates Intel **2x faster** (`+1 Intel/sec`) and reveals Fog of War **2 hops away**. Ideal on safe rear cities. |
| **Diamond (`1.5X`)** | **Black Site** | 15 Intel | Fortified stronghold. Defending operatives fight at **1.5x strength** against incoming attacks. Ideal on central chokepoints. |

*Note: If a specialised city is captured by an opponent, it reverts to a standard Safe House.*

---

## 7. Fog of War & Combat Rules

All combat in **SPY NETWORK** is **100% deterministic**—there are no dice rolls or random chance.

### Fog of War (`ENCRYPTED`)
- You see exact operative counts and specialisations on **cities you own** and **directly connected neighbour cities** (1 hop away).
- An **Intelligence Hub** extends your vision to **2 hops away**.
- Distant cities outside your vision appear with a `?` and the label **`ENCRYPTED`** until you expand closer or trigger a **Surveillance Sweep**.

### Mid-Flight Interceptions (1-to-1)
If two opposing squads travel in **opposite directions along the same dotted flight path**, they clash mid-flight. Equal numbers cancel each other out **1-to-1**, and any surviving operatives continue to their destination.

### Capturing a City
- Against a **Safe House** or **Intelligence Hub** (`1.0x` defence): your arriving squad must outnumber the defending operatives. Remaining attackers occupy the city.
- Against a **Black Site** (`1.5x` defence): every defender counts as `1.5` operatives. For example, **10 defenders** in a Black Site have an effective defence strength of **15**—an enemy must send **16 or more operatives** to capture it.

---

## 8. Covert Operations (Bottom-Right Action Bar)

Spend accumulated **Intel** to disrupt your opponent or gather intelligence:

| Operation | Cost | How to Use | Effect |
| :--- | :--- | :--- | :--- |
| **Surveillance Sweep** | **10 Intel** | **1 tap:** tap `Sweep · 10`. | Instantly reveals every city, specialisation, operative count, and moving squad across the entire map for **8 seconds**. |
| **Signal Jam** | **20 Intel** | **2 taps:** tap `Signal Jam · 20`, then tap any enemy city. | Freezes the target city for **10 seconds** so it cannot dispatch operatives. Triggers an immediate warning alert in the Wiretap Log. |
| **Double Agent** | **25 Intel** | **2 taps:** tap `Double Agent · 25`, then tap any enemy city. | Secretly compromises the enemy city (marked `DA` only on your screen). Completely invisible to your rival until they next dispatch operatives from that city—at which point **50% defect to your side mid-flight**, reversing course to raid the compromised city as a breach alert sounds! |

---

## 9. Encrypted Comms Sidebar & Audio Cues

Tap **Comms** in the top bar to show or hide the right-hand sidebar (taking roughly 28% width on landscape tablets):

- **Top Status Panel:** Displays the 6-minute Operation Clock, your current Intel and earn rate, and a Cyan-vs-Crimson city control bar.
- **Wiretap Log (Middle):** Real-time tactical alerts for city captures, Signal Jams, and Double Agent breaches.
- **Direct Channel (Bottom):** Live encrypted text chat between both players over PeerJS, with timestamps and an unread counter badge when the sidebar is collapsed.

### Synthesised Cold War Audio (Mute Toggle in Top Bar)
- **Radar Ping:** Selecting a city or switching dispatch strength.
- **Sonar Thump:** Capturing a city.
- **Static Buzz:** Signal Jam deployed or detected.
- **Covert Breach Chime:** Double Agent defection triggered mid-flight.
- **Morse-Code Tap:** Incoming message in Direct Channel chat.
