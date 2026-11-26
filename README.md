# THE LAST WARD

First-person psychological horror escape-room game for desktop browsers, built with
Babylon.js + TypeScript + Vite.

> *Some doors should never be opened.*

**Status:** Prototype 1. One patient room, a corridor, flashlight, doors, and ambient audio.
See [docs/DESIGN.md](docs/DESIGN.md) (revision 2) and the original concept in
[docs/concept-v1.md](docs/concept-v1.md).

## Requirements

- Node.js 20+ (developed on 22)
- A desktop browser with WebGL 2 (Chrome, Edge, Firefox, Safari 15+)

## Commands

```bash
npm install        # install dependencies
npm run dev        # dev server at http://localhost:5173
npm test           # unit tests (Vitest)
npm run lint       # Biome lint + format check
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

Play in Indonesian: `http://localhost:5173/?lang=id`

## Controls

| Action | Key |
|---|---|
| Move | WASD / arrow keys |
| Look | Mouse |
| Sprint | Shift |
| Crouch | C |
| Interact | E |
| Flashlight | F |
| Pause | Esc |

Crouch is **C**, not Ctrl: Ctrl+W would close the browser tab.

## Project layout

```text
src/
  config/        tuning values and key bindings
  core/          Game (composition root), InputManager, Settings
  player/        PlayerController, Flashlight, StaminaModel, BatteryModel
  environment/   HospitalLevel, DoorController, DoorState, procedural textures
  systems/       AudioSystem (procedural Web Audio), Interactable
  ui/            HUD, start and pause menus (DOM)
  i18n/          en.json, id.json, t()
tests/           Vitest unit tests for the pure logic modules
docs/            design documents
```

Pure-logic modules (`StaminaModel`, `BatteryModel`, `DoorState`, `Settings`,
`controls`, `i18n`) have no Babylon dependency and are unit tested.

## Assets and licensing

Prototype 1 uses **no third-party assets**. All textures are painted on a canvas
and all sounds are synthesized with the Web Audio API at runtime. Keep an asset
register (source and license) once external assets are added.

## Development notes

- In dev builds, `window.__game` exposes the game instance, and `__game.debugPlay()`
  enters play mode without pointer lock (for automated browsers and embedded previews).
- A green FPS counter shows in the top-right corner in dev builds only.
