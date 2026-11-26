# THE LAST WARD

## Game Concept Document

**Genre:** 3D Psychological Horror / Escape Room\
**Perspective:** First-person\
**Mode:** Single-player\
**Platform:** Web browser (desktop-first)\
**Engine:** Babylon.js\
**Language:** English initially, with Indonesian localization planned\
**Target:** Commercial indie game release\
**Initial scope:** A polished, complete first chapter that can later
expand into a full game

------------------------------------------------------------------------

## 1. High Concept

**THE LAST WARD** is a first-person 3D psychological horror escape-room
game set inside an abandoned psychiatric hospital. The player awakens in
a patient room with no clear memory of how they arrived. To escape, they
must explore the hospital, restore essential systems, solve
environmental puzzles, uncover records about a long-hidden incident, and
avoid a hostile presence still roaming the building.

The experience emphasizes tension, exploration, environmental
storytelling, puzzle-solving, and survival rather than constant combat.

**Tagline:** *Some doors should never be opened.*

## 2. Core Pillars

1.  **Atmosphere first** --- lighting, sound, architecture, and
    environmental details create sustained unease.
2.  **Meaningful exploration** --- rooms contain clues, useful objects,
    narrative fragments, or routes that connect to progression.
3.  **Fair but challenging puzzles** --- solutions are discoverable
    through observation and clues, not arbitrary guessing.
4.  **Vulnerable player** --- the player survives through awareness,
    hiding, and resource management rather than fighting.
5.  **Consequential discovery** --- documents, recordings, and
    environmental clues gradually reveal what happened at the hospital.

## 3. Setting and Story

### Location

Blackwood Psychiatric Hospital is an isolated institution that was
closed twenty years ago following a mysterious incident. Official
records are incomplete, staff accounts conflict, and the fate of many
patients remains unknown.

### Premise

The protagonist wakes in a patient room. The exit is locked, the
building's power is unreliable, and the corridors appear deserted. As
the player searches for a way out, they discover patient files, medical
notes, photographs, CCTV recordings, and audio logs that point toward a
concealed history.

Something is still inside the hospital. It reacts to sound and may
search areas where it last detected the player.

### Narrative approach

-   Reveal the story through environmental clues, documents, recordings,
    and optional discoveries.
-   Keep the protagonist's identity and the full incident mysterious
    during the opening chapter.
-   Use restraint: avoid explaining every frightening event.
-   Make optional discoveries enrich the story without blocking the main
    route.

## 4. Gameplay Loop

1.  Explore an area and identify blocked routes or objectives.
2.  Search nearby rooms for clues, tools, keys, and documents.
3.  Interpret clues and solve a puzzle.
4.  Unlock a route or restore a system.
5.  Manage the flashlight, stamina, and threat.
6.  Reach a safe transition point and progress to the next area.

## 5. Core Mechanics

### First-person movement

-   WASD: move
-   Mouse: look around
-   Shift: sprint
-   Ctrl: crouch
-   E: interact
-   Esc: pause

Movement should feel responsive but grounded. Sprinting consumes
stamina. Collision prevents the player from walking through walls and
solid objects.

### Interaction

The player can inspect, collect, use, and operate selected objects. An
interaction prompt appears when the player looks at a usable object and
is within range.

Examples: - Open and close doors - Pick up keys and batteries - Read
notes and patient files - Operate switches and electrical panels -
Inspect photographs and recordings

### Inventory

The inventory stores important objects and evidence. Items should have
clear names, descriptions, and intended uses. Some puzzles may require
combining or using an item on a world object.

### Flashlight and resources

-   The flashlight illuminates dark areas.
-   Battery charge is limited.
-   Spare batteries are placed deliberately to support pacing.
-   Resource scarcity should create tension without causing avoidable
    softlocks.

### Hiding and stealth

The player can hide in designated locations such as lockers or beneath
certain furniture. Hiding is not a guaranteed escape: the player must
enter before being spotted and avoid making noise.

### Puzzle design

Planned puzzle types: - Keypad codes derived from environmental clues -
Electrical routing or power restoration - Symbol and sequence puzzles -
Locked doors requiring specific keys or tools - Item-based mechanisms

Puzzle rules: - Every required solution must have discoverable clues. -
Avoid pixel-hunting and unclear interaction targets. - Provide optional
hints through environmental details. - Test every puzzle for clarity and
softlock risks.

## 6. Threat and Monster AI

The main creature should create pressure through uncertainty, sound, and
pursuit. The player is not expected to defeat it in the initial design.

### AI states

  State         Behavior
  ------------- ------------------------------------------
  Patrol        Moves through designated routes
  Investigate   Checks a suspicious sound or disturbance
  Chase         Pursues a player it has detected
  Search        Searches the last known player location
  Return        Resumes patrol after losing the player

### Detection

The creature may detect the player through: - Line of sight - Distance -
Loud movement such as sprinting - Noisy interactions or dropped objects

Detection should be understandable and consistent. Difficulty can adjust
detection range, search duration, and recovery time.

## 7. World and Chapter Structure

The full concept can expand across several areas. The first release
should focus on a polished opening chapter.

  -----------------------------------------------------------------------
  Chapter                 Location                Main objective
  ----------------------- ----------------------- -----------------------
  Prologue                Patient room            Escape the starting
                                                  room

  Chapter 1               Main corridor           Restore essential power
                                                  and reach the archive

  Chapter 2               Records archive         Discover the identity
                                                  and history of a
                                                  patient

  Chapter 3               Operating theatre       Solve a
                                                  medical-equipment
                                                  puzzle

  Chapter 4               Basement                Navigate the threat and
                                                  restore access

  Final chapter           Control room            Reveal the central
                                                  secret and escape
  -----------------------------------------------------------------------

### Recommended first playable release

Build a complete vertical slice containing: - One patient room - A
connected corridor - Two or three exploration rooms - One locked route -
Two puzzle types - One short monster encounter - A clear chapter ending

This scope is more achievable and easier to polish than building the
entire hospital immediately.

## 8. Visual Direction

**Style:** Realistic cinematic 3D, with controlled performance costs.

### Environment

-   Cracked paint, stained walls, rusted fixtures, dust, and abandoned
    medical equipment
-   Strong visual landmarks to help players navigate
-   Carefully composed sightlines and blocked views
-   Reusable modular wall, floor, ceiling, and doorway assets

### Lighting and color

-   Muted charcoal, grey, dirty green, and restrained dark red accents
-   Mostly low-light environments with deliberate pools of visibility
-   Flickering practical lights used sparingly
-   Selective fog and volumetric effects where performance allows
-   Baked lighting for static spaces and limited dynamic lights for
    gameplay

### Camera and interface

-   First-person camera
-   Minimal HUD to preserve immersion
-   Contextual interaction prompts
-   Inventory and pause screens with readable, restrained styling
-   Accessibility options for brightness, sensitivity, subtitles, and
    audio levels

## 9. Audio Direction

Audio is a primary horror system, not just decoration.

Planned audio layers: - Continuous environmental ambience - Distant
metallic impacts and building creaks - Player footsteps that vary by
surface - Door, switch, and object interaction sounds - Spatialized
creature sounds - Sparse musical cues for selected story and threat
moments

Important sounds should communicate useful information. Avoid using loud
jump scares as a substitute for tension.

## 10. User Interface and Game Flow

### Main menu

-   New Game
-   Continue
-   Settings
-   Credits
-   Quit / return to title as supported by the browser

### In-game HUD

-   Contextual interaction prompt
-   Stamina indicator shown when relevant
-   Flashlight battery indicator
-   Subtitle display
-   Objective update notifications

### Pause menu

-   Resume
-   Settings
-   Restart checkpoint
-   Return to main menu

### Save system

For the initial browser release: - Save at deliberate checkpoints. -
Store progress and collected key items. - Use IndexedDB for local
persistence where appropriate. - Handle corrupted or missing save data
gracefully. - Explain that browser storage can be cleared by the user.

## 11. Technology Stack

  Technology                      Purpose
  ------------------------------- -----------------------------------------
  Babylon.js                      3D rendering and game engine
  TypeScript                      Main programming language
  Vite                            Development server and production build
  Blender                         3D modeling, rigging, and animation
  GLB / glTF                      3D asset delivery format
  Web Audio API / Babylon audio   Sound playback and spatial audio
  IndexedDB                       Local save data
  Vitest                          Unit tests
  Playwright                      Browser-based end-to-end tests
  Git                             Version control

Use WebGL 2 as the baseline renderer for broad browser compatibility.
Evaluate WebGPU as an optional enhancement where supported. Physics
integration should be selected and tested early; Havok is one possible
Babylon.js-compatible option.

## 12. Proposed Project Architecture

``` text
the-last-ward/
├── public/
│   └── assets/
│       ├── models/
│       │   ├── environment/
│       │   ├── characters/
│       │   ├── monsters/
│       │   └── props/
│       ├── textures/
│       ├── audio/
│       │   ├── ambient/
│       │   ├── sfx/
│       │   ├── footsteps/
│       │   └── music/
│       └── fonts/
├── src/
│   ├── core/
│   │   ├── Game.ts
│   │   ├── Engine.ts
│   │   ├── SceneManager.ts
│   │   └── GameState.ts
│   ├── player/
│   │   ├── PlayerController.ts
│   │   ├── PlayerCamera.ts
│   │   ├── PlayerMovement.ts
│   │   ├── PlayerHealth.ts
│   │   └── PlayerStamina.ts
│   ├── systems/
│   │   ├── InteractionSystem.ts
│   │   ├── InventorySystem.ts
│   │   ├── PuzzleSystem.ts
│   │   ├── QuestSystem.ts
│   │   ├── SaveSystem.ts
│   │   ├── AudioSystem.ts
│   │   └── CheckpointSystem.ts
│   ├── ai/
│   │   ├── MonsterAI.ts
│   │   ├── StateMachine.ts
│   │   ├── PatrolState.ts
│   │   ├── InvestigateState.ts
│   │   ├── ChaseState.ts
│   │   └── SearchState.ts
│   ├── puzzles/
│   │   ├── KeypadPuzzle.ts
│   │   ├── PowerPuzzle.ts
│   │   ├── SymbolPuzzle.ts
│   │   └── DoorPuzzle.ts
│   ├── environment/
│   │   ├── LightingManager.ts
│   │   ├── FogManager.ts
│   │   ├── DoorController.ts
│   │   └── EnvironmentManager.ts
│   ├── scenes/
│   │   ├── MainMenuScene.ts
│   │   ├── HospitalScene.ts
│   │   ├── BasementScene.ts
│   │   └── EndingScene.ts
│   ├── ui/
│   │   ├── HUD.ts
│   │   ├── InventoryUI.ts
│   │   ├── PauseMenu.ts
│   │   ├── SettingsMenu.ts
│   │   └── MainMenu.ts
│   ├── config/
│   ├── utils/
│   └── main.ts
├── tests/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

This is the intended architecture, not a requirement to create every
file on day one. Add modules as their features are implemented.

## 13. Development Roadmap

  Phase             Deliverable
  ----------------- ------------------------------------------------------
  1\. Setup         Vite, TypeScript, Babylon.js, initial scene
  2\. Player        First-person camera, movement, collision, sprint
  3\. Environment   Blockout, rooms, doors, lighting
  4\. Interaction   Object inspection, pickup, inventory
  5\. Puzzles       Keypad and power restoration puzzles
  6\. Threat        Monster model, state machine, detection, chase
  7\. Atmosphere    Soundscape, flashlight, environmental events
  8\. Game flow     Menu, objectives, checkpoints, save/load
  9\. Polish        Performance, accessibility, usability, bug fixes
  10\. Release      Production build, hosting, store page, documentation

### First prototype acceptance criteria

The first prototype is successful when: 1. The game loads in a desktop
browser. 2. The player can move with WASD and look with the mouse. 3.
Pointer lock can be entered and exited correctly. 4. The player collides
with walls and cannot pass through them. 5. A working flashlight
illuminates the environment. 6. A door can be opened and closed with the
interaction key. 7. Ambient audio plays after a user gesture where
browser policies require it. 8. The scene runs reliably without critical
console errors.

## 14. Performance and Quality Targets

Initial targets, to be validated on representative hardware: -
Desktop-first browser support - 1080p target resolution - 60 FPS target
on suitable hardware - 30 FPS minimum target on the agreed minimum
specification - WebGL 2 baseline - Progressive loading of chapter
assets - Compressed textures and optimized GLB models - Level of detail
for distant objects - Baked lighting for static environments - Limited
dynamic shadows and real-time lights - Low, Medium, and High graphics
presets

The game should be profiled early on integrated graphics as well as
dedicated GPUs. Visual quality must be balanced against loading time,
memory use, and stable frame rate.

## 15. Publishing and Commercial Readiness

Potential distribution: - **itch.io** for an indie game page, demo
distribution, and early feedback. - **Cloudflare Pages** or **Netlify**
for hosting the browser build. - A custom domain and dedicated landing
page for the project.

Before release: - Test supported browsers and screen sizes. - Provide
clear controls and accessibility settings. - Include credits and asset
license acknowledgements. - Verify commercial-use rights for every
model, texture, font, sound, and music track. - Add a privacy notice if
analytics or external services are used. - Test save behavior and
communicate browser-storage limitations. - Prepare screenshots, trailer,
description, and minimum system requirements.

## 16. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  3D performance is too demanding     Profile early, optimize assets, use
                                      baked lighting and quality presets

  Scope becomes too large             Ship one polished chapter before
                                      expanding

  Puzzle logic causes softlocks       Automated tests and full
                                      playthrough testing

  Monster AI feels unfair             Clear detection rules, readable
                                      audio and visual cues

  Browser blocks audio or pointer     Start these features from explicit
  lock                                user interaction and provide
                                      fallback messaging

  Asset licensing problems            Maintain an asset register with
                                      source and license

  Save data is lost                   Validate save data and provide
                                      clear checkpoint behavior
  -----------------------------------------------------------------------

## 17. Success Criteria for the First Release

The first release should: - Deliver a complete, understandable chapter
with a satisfying ending. - Teach movement and interaction without
lengthy tutorials. - Include at least two distinct puzzle mechanics. -
Include a memorable but fair monster encounter. - Tell a meaningful part
of the story through exploration. - Run reliably on the published
minimum browser and hardware requirements. - Include working menus,
settings, checkpoints, and save/load. - Use only assets cleared for the
intended distribution.

------------------------------------------------------------------------

## 18. Immediate Next Step

Begin with **Prototype 1: First-Person Horror Environment**. Do not
build the full hospital or monster AI yet.

Implement, in order: 1. Vite + TypeScript + Babylon.js project setup. 2.
A single 3D room with floor, walls, ceiling, and a door. 3. First-person
movement and mouse look. 4. Collision. 5. Flashlight. 6. Door
interaction. 7. Ambient audio.

Once this small environment is playable and stable, use it as the
foundation for the first chapter.

**Project principle:** Build a small, polished, playable experience
first; expand only after its core loop is enjoyable and technically
stable.
