# CALLSIGN: MANNY

**A zero-dependency, low-poly 3D tactical jet combat game** built with vanilla WebGL and HTML5 Canvas — playable right in the browser on desktop (up to 4K `3840×2160`) and mobile phones.

[![Play Live](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-39ff14?style=for-the-badge)](https://chrisgeorgeii.github.io/callsign-manny/)
![WebGL](https://img.shields.io/badge/WebGL-1.0-38e8ff?style=for-the-badge)
![Zero Dependencies](https://img.shields.io/badge/Build-Zero%20Dependencies-ffb000?style=for-the-badge)

> **Play now:** https://chrisgeorgeii.github.io/callsign-manny/

---

## Features

- **9 Playable Aircraft (Fighters, Multirole, CAS, Naval Striker & Heavy Bombers)** — F-22 Raptor, F-15EX Eagle II, MiG-29 Fulcrum, **F-16C Falcon** (multirole with selectable AA / Bomb / Cruise loadouts), **A-10C Warthog** (Close Air Support with auto-firing GAU-8 30mm & AGM-65 Mavericks), **F/A-18F Super Hornet** (Naval Cruise Striker with AGM-84 Harpoon anti-ship missiles), **F-35 Lightning II** (stealth multirole with all 3 loadouts), plus the **B-1B Lancer** and **B-21 Raider** heavy bombers.
- **2 Distinct Combat Levels**:
  - **Level 1 — Archipelago (Air / Sea)**: Classic dogfighting over the ocean and volcanic islands against enemy interceptors, heavy bombers, naval destroyers, and the Airborne Command Fortress boss.
  - **Level 2 — Iron Frontier (Land Assault)**: Overland desert/mesa theater packed with ground units — Armored Tanks, Mobile SAM Batteries, AA Flak Emplacements, Reinforced Command Bunkers, and the **Iron Dreadnought** mobile ground fortress boss.
- **First-Person Cockpit & Third-Person Chase Cameras** — swap mid-flight anytime (`V` on keyboard, `Y` on controller, or `1ST/3RD` button on mobile).
- **USB / Bluetooth Controller & Steam Machine Ready** — plug-and-play Web Gamepad API support for Xbox, PlayStation, Nintendo, and SteamOS / Steam Virtual Gamepads (with radial deadzone, active-slot auto-switching, Linux `evdev` fallback, dual-rumble haptics, and full menu navigation).
- **Playable Completely Muted** — visual center-reticle missile lock ring & `MISSILE LOCKED — FIRE!` banner (fighters), curved 3D CCIP bomb trajectory & `DROP — IN BLAST ZONE` cue (bombers), gun lead pipper, pulsing red screen-edge strobe for incoming missiles, and high-contrast target brackets.
- **Tactical Flight & Weapon Physics** — solid low-poly islands & desert mesas with terrain collision, splash-damage free-fall JDAM / GBU-57 bombs, surface-prioritizing Cruise Missiles & AGM-65 Mavericks, 10-second rocket fuel on homing missiles, decoy flares, **smart Auto-Fire guns** (toggleable in Flight Systems, built-in on the A-10C, and auto-enabled on `EASY`), and 4 difficulty presets (`EASY`, `ROOKIE`, `VETERAN`, `ACE`).
- **4K & Mobile Ready** — proportional HUD scaling up to `3840×2160`, compact phone menus, and an auto-enabled multi-touch flight stick + combat button pad.
- **Procedural Web Audio Synth** — turbine/afterburner bed, Vulcan & 30mm cannons, bomb release whistle, missile lock/launch, flares, and explosions with zero external audio files.

---

## Playable Aircraft

| Aircraft | Role | Secondary Weapon | Basic Gun | Specialty |
| --- | --- | --- | --- | --- |
| **F-22 Raptor** | Stealth Fighter | 5× AIM-9X Missiles | Vulcan | Balanced speed & agility; stealth coating slows enemy missile locks |
| **F-15EX Eagle II** | Heavy Fighter | 6× AIM-9X Missiles | Heavy Vulcan | Highest top speed, strong armor, and heavy cannon punch |
| **MiG-29 Fulcrum** | Agile Dogfighter | 4× R-73 Missiles | Vulcan | Tightest turn rate, fastest barrel rolls, and quickest flare recharge |
| **F-16C Falcon** | Multirole Fighter | Selectable (`AIM-9X` / `JDAM` / `AGM-84`) | Vulcan | Flexible multirole loadout selector in the Hangar; heavier ordnance reduces speed & agility |
| **A-10C Warthog** | Close Air Support | 6× AGM-65 Mavericks | GAU-8 30mm | Slow, heavily armored tank-buster; built-in auto-firing GAU-8 30mm cannon on any difficulty |
| **F/A-18F Super Hornet** | Naval Cruise Striker | 6× AGM-84 Harpoons | Vulcan | Long-range splash Cruise Missiles with heavy bonus damage to naval destroyers & ground units |
| **F-35 Lightning II** | Stealth Multirole | Selectable (`AIM-120` / `JDAM-ER` / `JASSM`) | 25mm GAU | Elite 5th-gen stealth multirole with all 3 loadouts and minimal mobility penalty |
| **B-1B Lancer** | Supersonic Bomber | 8× JDAM Bombs | Upgraded 30mm | Supersonic heavy bomber; area-blast bombs + rapid, low-heat 30mm gun |
| **B-21 Raider** | Stealth Bomber | 6× GBU-57 Bombs | Elite 30mm | Flying-wing stealth bomber; massive splash bombs + elite 30mm gun |

---

## Controls

### Desktop (Keyboard + Mouse + USB / Bluetooth Controller)

| Action | Keyboard | Mouse | Xbox / Gamepad |
| --- | --- | --- | --- |
| **Pitch Up / Down** | `W` / `S` or `↑` / `↓` | Move Mouse (optional) | `Left Stick` or `D-Pad` |
| **Bank Turn Left / Right** | `A` / `D` or `←` / `→` | Move Mouse (optional) | `Left Stick` or `D-Pad` |
| **Afterburner** | `Shift` | Forward Side Button (`MB5`) | `RT` (Right Trigger) |
| **Airbrake** | `C` or `Ctrl` | Back Side Button (`MB4`) | `LT` (Left Trigger) |
| **Autocannon (Vulcan / 30mm Gun)** | `Space` | Left Click (`LMB`) | `A` or `RB` |
| **Fire Missile / Drop Bomb** | `E` | Right Click (`RMB`) | `B` |
| **Deploy Decoy Flares** | `F` | Middle Click (`MMB`) | `X` or `LB` |
| **Swap Camera (1st / 3rd)** | `V` | — | `Y` |
| **Pause / Settings** | `Esc` or `P` | — | `Start` / `Menu` |

> **Controller Tip:** Plug in your USB Xbox controller (or pair via Bluetooth) and press any button while the game window is focused. In the Hangar, use `Left Stick`, `D-Pad`, or `LB`/`RB` to pick an aircraft, `B` to cycle multirole loadouts (F-16C / F-35), `Y` to switch levels, `X` to cycle difficulty, and `A` or `Start` to launch (and `B` on Pause/Debrief to return to the Hangar).

#### Steam Machine / SteamOS (Google Chrome)

- **Gaming Mode (Big Picture):** Open Google Chrome's **Controller Settings** before launching and switch the layout from *Web Browser* to **Gamepad with Joystick Trackpad** (or **Gamepad**).
- **Desktop Mode:** Hold the **Menu / Start** button for ~2 seconds to switch Steam Input from Desktop (mouse) mode into **Gamepad** mode, then press any button with the game tab focused.
- **Audio:** Click the page once if Chrome keeps audio muted until the first click.

### Phone / Tablet (Multi-Touch)

Touch controls enable automatically on mobile devices (and can also be toggled via **TOUCH PAD** in the Hangar or Pause menu).

- **Left Thumb**: Virtual Flight Stick (pitch & bank turn; respects `INVERT Y`)
- **Right Thumb**: `FIRE` (Vulcan / 30mm hold), `MSL` / `BMB` (Missile or Bomb tap; glows red on `LOCK` or `DROP`), `FLARE` (tap), `AB` (Afterburner hold), `BRK` (Airbrake hold)
- **Top Bar**: `1ST/3RD` camera toggle and `II` Pause button
- **Tip**: Rotate to **landscape** and use **Add to Home Screen** (iOS Safari / Android Chrome) for fullscreen play.

---

## Run Locally

No Node.js, bundler, or server is required:

1. Clone or download this repository.
2. Double-click `index.html` to launch directly in any modern browser.

---

## Project Structure

```text
callsign-manny/
├── index.html        # Entry point, Hangar/Level/Pause/Debrief UI, touch controller markup
├── style.css         # Tactical HUD, 4K scaling, and compact mobile/touch styles
├── js/
│   ├── math.js       # Vec3, Mat4, Euler flight basis, 3D-to-screen projection
│   ├── meshes.js     # Procedural low-poly jets, bombers, ships, ground units, islands, mesas & clouds
│   ├── renderer.js   # Lightweight WebGL 1.0 renderer with level-themed lighting & fog
│   ├── audio.js      # Procedural Web Audio API sound effects, bomb whistle & jet synth
│   ├── entities.js   # Fighter/bomber specs, difficulty presets, flight & air/ground enemy AI
│   ├── hud.js        # 2D Canvas tactical HUD, radar, CCIP bomb sight, lead pipper & cockpit overlay
│   ├── touch.js      # Multi-touch virtual flight stick & dynamic combat button controller
│   ├── gamepad.js    # Web Gamepad API support (Xbox/PlayStation/SteamOS, Linux evdev fallback & haptics)
│   └── game.js       # Main loop, Level 1 & 2 wave spawners, ballistic bombs, missiles & camera modes
```
