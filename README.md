# CALLSIGN: MANY

**A zero-dependency, low-poly 3D tactical jet combat game** built with vanilla WebGL and HTML5 Canvas — playable right in the browser on desktop (up to 4K `3840×2160`) and mobile phones.

[![Play Live](https://img.shields.io/badge/Play%20Live-GitHub%20Pages-39ff14?style=for-the-badge)](https://chrisgeorgeii.github.io/callsign-many/)
![WebGL](https://img.shields.io/badge/WebGL-1.0-38e8ff?style=for-the-badge)
![Zero Dependencies](https://img.shields.io/badge/Build-Zero%20Dependencies-ffb000?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-e6f2ec?style=for-the-badge)

> **Play now:** https://chrisgeorgeii.github.io/callsign-many/

---

## Features

- **3 Playable Fighter Jets** with distinct flight models, loadouts, and procedural low-poly 3D models.
- **First-Person Cockpit & Third-Person Chase Cameras** — swap mid-flight anytime (`V` on desktop, `1ST/3RD` button on mobile).
- **Playable Completely Muted** — visual center-reticle missile lock ring & `MISSILE LOCKED — FIRE!` banner, gun lead pipper, pulsing red screen-edge strobe for incoming missiles, and high-contrast target brackets.
- **Escalating Combat Waves** — Air Superiority interceptors, Heavy Bomber formations, Naval Guided-Missile Destroyers, and the **Airborne Command Fortress** boss fight (plus endless waves & saved high scores).
- **Tactical Flight & Weapon Physics** — solid low-poly volcanic islands with terrain & mid-air collision damage, 10-second rocket fuel on homing missiles, decoy flares, and 3 difficulty presets (`ROOKIE`, `VETERAN`, `ACE`).
- **4K & Mobile Ready** — proportional HUD scaling up to `3840×2160`, compact phone menus, and an auto-enabled multi-touch flight stick + combat button pad.
- **Procedural Web Audio Synth** — turbine/afterburner bed, Vulcan cannon, missile lock/launch, flares, and explosions with zero external audio files.

---

## Playable Aircraft

| Aircraft | Role | Missiles | Specialty |
| --- | --- | --- | --- |
| **F-22 Raptor** | Stealth Dominance | 5× AIM-9X | Balanced speed & agility; stealth coating slows enemy missile locks |
| **F-15EX Eagle II** | Heavy Strike | 6× AIM-9X | Highest top speed, heaviest armor, and hardest-hitting Vulcan cannon |
| **MiG-29 Fulcrum** | Agile Dogfighter | 4× R-73 | Tightest turn rate, fastest barrel rolls, and quickest flare recharge |

---

## Controls

### Desktop (Keyboard + Mouse)

| Action | Keyboard | Mouse |
| --- | --- | --- |
| **Pitch Up / Down** | `W` / `S` or `↑` / `↓` | Move Mouse (optional) |
| **Bank Turn Left / Right** | `A` / `D` or `←` / `→` | Move Mouse (optional) |
| **Afterburner** | `Shift` | Forward Side Button (`MB5`) |
| **Airbrake** | `C` or `Ctrl` | Back Side Button (`MB4`) |
| **Vulcan Autocannon** | `Space` | Left Click (`LMB`) |
| **Fire Homing Missile** | `E` | Right Click (`RMB`) |
| **Deploy Decoy Flares** | `F` | Middle Click (`MMB`) |
| **Swap Camera (1st / 3rd)** | `V` | — |
| **Pause / Settings** | `Esc` or `P` | — |

### Phone / Tablet (Multi-Touch)

Touch controls enable automatically on mobile devices (and can also be toggled via **TOUCH PAD** in the Hangar or Pause menu).

- **Left Thumb**: Virtual Flight Stick (pitch & bank turn; respects `INVERT Y`)
- **Right Thumb**: `FIRE` (Vulcan hold), `MSL` (Missile tap, glows red on `LOCK`), `FLARE` (tap), `AB` (Afterburner hold), `BRK` (Airbrake hold)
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
callsign-many/
├── index.html        # Entry point, Hangar/Pause/Debrief UI, touch controller markup
├── style.css         # Tactical HUD, 4K scaling, and compact mobile/touch styles
├── js/
│   ├── math.js       # Vec3, Mat4, Euler flight basis, 3D-to-screen projection
│   ├── meshes.js     # Procedural flat-shaded low-poly 3D jets, ships, islands & clouds
│   ├── renderer.js   # Lightweight WebGL 1.0 renderer with directional lighting & fog
│   ├── audio.js      # Procedural Web Audio API sound effects & jet engine synth
│   ├── entities.js   # Aircraft specs, difficulty presets, player flight & enemy AI
│   ├── hud.js        # 2D Canvas tactical HUD, radar, lead pipper, lock & cockpit overlay
│   ├── touch.js      # Multi-touch virtual flight stick & combat button controller
│   └── game.js       # Main loop, wave spawner, collisions, missiles & camera modes
└── LICENSE           # MIT License
```

---

## License

Released under the [MIT License](LICENSE).
