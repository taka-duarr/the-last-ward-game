# THE LAST WARD — Design Revision 2

This document **amends** [concept-v1.md](concept-v1.md). Everything in v1 still
applies except where a section below replaces or extends it. Section numbers
refer to v1.

---

## R1. Controls (replaces v1 §5 "First-person movement")

| Action | Key | Note |
|---|---|---|
| Move | W A S D / arrow keys | Uses `KeyboardEvent.code`, so it works on AZERTY/QWERTZ |
| Look | Mouse | Raw input (`unadjustedMovement`) where supported |
| Sprint | Shift | Forward only, consumes stamina |
| Crouch | **C** | **Not Ctrl**: Ctrl+W closes the browser tab and pointer lock cannot block it |
| Interact | E | |
| Flashlight | F | |
| Pause | Esc | **Event driven, not a key binding**: the browser releases pointer lock on Esc, and the game pauses on `pointerlockchange` |

Rules:
- Never bind Ctrl, Meta or Esc. A unit test enforces this (`tests/config.test.ts`).
- Any loss of pointer lock (Esc, alt-tab, a browser prompt) opens the pause menu.
- Resume re-requests pointer lock from a click. Chrome refuses a re-lock for about
  1 s after Esc, so the menu shows a retry hint instead of failing silently.

## R2. Main menu (amends v1 §10)

Remove **Quit**: a web page cannot close itself. Replace it with **Exit fullscreen**
once fullscreen mode exists. The desktop (Electron) build gets a real Quit.

## R3. Fail state and checkpoints (new; completes v1 §6 and §10)

- **Caught by the creature = death.** Short non-gory cutscene (grab, then black screen with audio),
  then reload at the **last checkpoint**.
- Reloading at a checkpoint restores: player position, inventory, puzzle states,
  door states, and flashlight charge as it was at the checkpoint, with a **minimum of 40 %**
  so the player cannot get stuck in the dark (anti-softlock).
- The creature's position resets to its patrol start, so it never spawns on the player.
- No health bar. `PlayerHealth.ts` from the v1 architecture is dropped; a single catch is enough
  in a stealth game and keeps the HUD minimal.
- Checkpoints sit at area transitions and after each puzzle solution, never right
  before a chase.

## R4. Noise model (new; makes v1 §6 "Detection" measurable)

Each action emits a noise event with a radius. The creature hears it if the
**path distance** (navmesh, not straight-line; walls dampen sound) is within the radius.

| Action | Noise radius | Note |
|---|---|---|
| Crouch walk | 0 m | Silent |
| Walk | 4 m | |
| Sprint | 12 m | |
| Door opened or closed normally | 6 m | |
| Locked door rattled | 8 m | |
| Item dropped or knocked over | 10 m | |
| Flashlight on | 0 m (sound) | Visible: adds 6 m to sight range while the beam hits the creature |
| Hiding in a locker | 3 m | When entering or leaving only |

Difficulty scales these radii (Easy ×0.7, Normal ×1.0, Hard ×1.3), along with
search duration and sight range. Every noise is also audible to the player, so
the rules can be learned by listening.

## R5. Vertical slice: puzzle dependency chart (new; makes v1 §7 concrete)

Target length: **25–40 minutes** on a first playthrough.

```text
[Patient room] -- door (open) --> [Corridor A]
                                     |
           +-------------------------+--------------------------+
           v                         v                          v
   [Nurse station]            [Storage room]             [Ward exit door]
   - patient file #17         - fuse (item)              LOCKED: needs power
   - note "4-digit code is    - spare battery            + keycard
     the day she arrived"
           |                         |
           v                         v
   [Records cabinet]           [Electrical room] <- fuse goes here
   KEYPAD: code from file      POWER PUZZLE: route power to "Ward A"
   -> keycard                  -> lights on, exit door powered
                                     |
                                     v
                         ** Creature encounter **
                         (power restored -> creature is drawn by the noise)
                                     |
                                     v
                  [Ward exit] keycard + power -> chapter end
```

- Two puzzle types, as v1 §7 requires: **keypad** and **power routing**.
- The two branches (keycard and power) can be completed in either order: no single blocking path.
- **Softlock audit:** every required item exists exactly once, is placed before the
  point where it is needed, and cannot be lost. The fuse is consumed only on success.
- The creature encounter is triggered (a scripted entry), not random, so it is fair on a first
  play. It uses the R4 noise model from then on.

## R6. Budgets (new; extends v1 §14)

| Budget | Target |
|---|---|
| First load (shell plus vertical slice) | **≤ 60 MB** transferred, ≤ 15 s on 25 Mbps |
| JS bundle (gzip) | ≤ 1.5 MB |
| Single file | **≤ 25 MB** (Cloudflare Pages limit); larger files go to R2 |
| Draw calls | ≤ 300 (Medium preset) |
| Dynamic shadow-casting lights | 1 (flashlight) plus baked/static maps |
| Texture format | KTX2 (Basis) via `gltf-transform` |
| Mesh compression | Meshopt |

Prototype 1 currently: **265 kB gzip** of JS, **0 asset files**
(all textures and audio are generated at runtime).

## R7. Technology stack (replaces v1 §11)

| Area | Choice | Note |
|---|---|---|
| Engine | Babylon.js 9 (**modular `@babylonjs/core` imports**) | Tree-shaking keeps the bundle small |
| Language and build | TypeScript 5.9 + Vite 8 | |
| Player collision | Babylon built-in collisions (`moveWithCollisions`) | Havok only if physical props are needed |
| Creature navigation | `recast-navigation-js` (navmesh) | Phase 6 |
| Audio | Raw Web Audio API (positional `PannerNode`, HRTF) | Prototype sounds are procedural; recordings replace them later |
| Settings | `localStorage`, validated on load | |
| Save game | IndexedDB via `idb-keyval`, **versioned schema** | Phase 8 |
| Lint and format | Biome | |
| Tests | Vitest (logic) + Playwright (smoke) | Playwright from Phase 8 |
| Asset pipeline | Blender → GLB → `gltf-transform` (KTX2 + Meshopt) | |
| Hosting | Cloudflare Pages + R2 for large assets, itch.io page | |
| Desktop (optional) | Electron | Ships its own Chromium, so WebGL is consistent; Tauri uses the OS webview |

Dropped: `@babylonjs/inspector` as an npm dependency (it pulls in React and Fluent UI).
Use the online Inspector or a dev-only CDN load if it is needed.

## R8. Localization (extends v1 header)

- All player-facing text lives in `src/i18n/en.json` and `src/i18n/id.json`.
  Code calls `t("key")`; hard-coded strings are not allowed.
- A unit test fails if the two files have different keys.
- Locale is chosen with `?lang=id` for now; a language option goes in Settings in Phase 8.

## R9. Creative direction (extends v1 §1 and §3)

**Distinctive hook (to decide before Chapter 1 content work).** The abandoned asylum is a
crowded setting, so the game needs one signature idea. Candidates:

1. **The ward remembers.** Rooms the player has already explored change subtly
   when the player is not looking (furniture moved, a door now open). This ties in with the
   protagonist's unreliable memory.
2. **It speaks with your noises.** The creature replays sounds the player made
   earlier (footsteps, a door) to lure them. This reuses the R4 noise system.
3. **Records rewrite.** A document's text differs the second time it is read,
   revealing who altered the official records.

**Mental-health sensitivity guideline.**
- The horror is the **institution and what was done there**, not patients or mental illness.
- Patients are victims with names and histories, not monsters.
- Avoid slurs and clichés ("crazy", "lunatic") in game text, except in period documents where the
  point is to criticise them.
- Add a content note on the start screen and store page.

## R10. Prototype 1 status

| v1 §13 acceptance criterion | Status | Evidence |
|---|---|---|
| 1. Loads in a desktop browser | ✅ | Chromium, WebGL 2, no console errors |
| 2. WASD movement and mouse look | ✅ | Manual mouse look with pitch clamp, configurable sensitivity, invert Y |
| 3. Pointer lock enters and exits correctly | ✅ | Esc → pause; refused lock → retry message |
| 4. Collides with walls | ✅ | Stops at wall − body radius (z 4.797 at a wall at 5.1, radius 0.3) |
| 5. Working flashlight | ✅ | Battery drains, flickers when low, casts shadows |
| 6. Door opens and closes with E | ✅ | Plus locked door, and a door that will not swing into the player |
| 7. Ambient audio after a user gesture | ✅ | AudioContext created in the start click |
| 8. No critical console errors | ✅ | |

Extras beyond v1 §18: sprint and stamina, crouch, footsteps, a pause menu with
accessibility settings (sensitivity, brightness, volume, invert Y), EN/ID localization,
a dev FPS counter, and 26 unit tests.
