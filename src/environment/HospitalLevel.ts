import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import type { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import { t } from "../i18n";
import { type Interactable, makeInteractable } from "../systems/Interactable";
import { type DoorCallbacks, DoorController } from "./DoorController";
import {
  ceilingTexture,
  fabricTexture,
  floorTexture,
  metalDoorTexture,
  wallTexture,
  woodTexture,
} from "./proceduralTextures";

/**
 * Prototype 1 blockout: one patient room plus a short corridor stub.
 *
 *          z
 *          ^      corridor (x -6..8, z 2.7..5.1), flickering tube light, locked ward door at x=8
 *   5.1 ---+----------------------------------------------
 *          |                                              |
 *   2.7 ---+-----------[door]-----------------------------
 *          |  patient room (x -2..2, z -2.5..2.5)
 *  -2.5 ---+--------------> x
 *
 * All static geometry is built from boxes with `checkCollisions` so the
 * player's collider cannot pass through walls, props, floor or ceiling.
 */

const WALL_T = 0.2;
const H = 3; // ceiling height

const ROOM = { x0: -2, x1: 2, z0: -2.5, z1: 2.5 };
const CORR = { x0: -6, x1: 8, z0: ROOM.z1 + WALL_T, z1: ROOM.z1 + WALL_T + 2.4 };
const DOOR_GAP = { x0: 0.3, x1: 1.3, height: 2.1 };

/** Player start: beside the bed, facing the door. Yaw is measured from +z. */
export const SPAWN = { position: new Vector3(-0.9, 0, -1.2), yaw: 0.55 } as const;

export interface LevelHooks extends DoorCallbacks {
  onSwitchFlipped: (position: Vector3) => void;
}

export interface FlickerLight {
  light: PointLight;
  tube: Mesh;
  baseIntensity: number;
  timer: number;
}

export class HospitalLevel {
  readonly doors: DoorController[] = [];
  readonly flickerLights: FlickerLight[] = [];
  /** Positions for positional ambience (e.g. the light hum). */
  readonly humSources: Vector3[] = [];
  /** Corridor centre, used to switch the objective once the player gets there. */
  readonly corridorBounds = CORR;

  private readonly matCache = new Map<string, StandardMaterial>();
  private moon?: SpotLight;

  constructor(
    private readonly scene: Scene,
    private readonly shadows: ShadowGenerator,
    private readonly hooks: LevelHooks,
  ) {
    this.buildLighting();
    this.buildShell();
    this.buildRoomProps();
    this.buildCorridorProps();
    this.buildDoors();
  }

  // ---------------------------------------------------------------- materials

  private textures?: Record<"wall" | "floor" | "ceiling" | "door" | "fabric" | "wood", Texture>;

  private tex() {
    if (!this.textures) {
      this.textures = {
        wall: wallTexture(this.scene),
        floor: floorTexture(this.scene),
        ceiling: ceilingTexture(this.scene),
        door: metalDoorTexture(this.scene),
        fabric: fabricTexture(this.scene),
        wood: woodTexture(this.scene),
      };
    }
    return this.textures;
  }

  /**
   * Materials are cached per (texture, tiling) pair, so walls of different
   * lengths keep a consistent texel density without one material per mesh.
   */
  private mat(
    kind: keyof ReturnType<HospitalLevel["tex"]> | "plain",
    uScale = 1,
    vScale = 1,
    color = new Color3(1, 1, 1),
    specular = 0.08,
  ): StandardMaterial {
    const key = `${kind}:${uScale.toFixed(2)}:${vScale.toFixed(2)}:${color.toHexString()}`;
    const cached = this.matCache.get(key);
    if (cached) return cached;
    const m = new StandardMaterial(`mat-${key}`, this.scene);
    if (kind !== "plain") {
      const base = this.tex()[kind];
      const tex = base.clone();
      tex.uScale = uScale;
      tex.vScale = vScale;
      m.diffuseTexture = tex;
    }
    m.diffuseColor = color;
    m.specularColor = new Color3(specular, specular, specular);
    m.specularPower = 24;
    this.matCache.set(key, m);
    return m;
  }

  // ---------------------------------------------------------------- helpers

  private box(
    name: string,
    center: Vector3,
    size: Vector3,
    material: StandardMaterial,
    opts: { collide?: boolean; castShadow?: boolean; alongZ?: boolean } = {},
  ): Mesh {
    // Box side faces have different UV orientations. Walls running along z are
    // therefore built as x-walls and turned 90°, so every wall shares one mapping.
    const m = opts.alongZ
      ? CreateBox(name, { width: size.z, height: size.y, depth: size.x }, this.scene)
      : CreateBox(name, { width: size.x, height: size.y, depth: size.z }, this.scene);
    if (opts.alongZ) m.rotation.y = Math.PI / 2;
    m.position.copyFrom(center);
    m.material = material;
    m.checkCollisions = opts.collide ?? true;
    m.receiveShadows = true;
    if (opts.castShadow) this.shadows.addShadowCaster(m);
    m.freezeWorldMatrix(); // static geometry
    return m;
  }

  /** Wall segment between two x (or z) coordinates; tiled ~1 repeat per 3 m (one repeat = full wall height). */
  private wallX(name: string, x0: number, x1: number, z: number, y0 = 0, y1 = H): Mesh {
    const len = x1 - x0;
    const h = y1 - y0;
    return this.box(
      name,
      new Vector3((x0 + x1) / 2, (y0 + y1) / 2, z),
      new Vector3(len, h, WALL_T),
      this.mat("wall", len / H, h / H),
    );
  }

  private wallZ(name: string, z0: number, z1: number, x: number): Mesh {
    const len = z1 - z0;
    return this.box(
      name,
      new Vector3(x, H / 2, (z0 + z1) / 2),
      new Vector3(WALL_T, H, len),
      this.mat("wall", len / H, 1),
      { alongZ: true },
    );
  }

  // ---------------------------------------------------------------- build

  private buildLighting(): void {
    // Very faint fill so pitch-black areas still read as space, not a void.
    const fill = new HemisphericLight("fill", new Vector3(0, 1, 0), this.scene);
    fill.intensity = 0.06;
    fill.diffuse = new Color3(0.55, 0.62, 0.7);
    fill.groundColor = new Color3(0.08, 0.07, 0.06);
    fill.specular = Color3.Black();

    // Cold moonlight leaking through the boarded window on the room's west wall.
    const moon = new SpotLight(
      "moonlight",
      new Vector3(ROOM.x0 - 1.2, 2.6, -0.6),
      new Vector3(1, -0.55, 0.15).normalize(),
      Math.PI / 5,
      3,
      this.scene,
    );
    moon.diffuse = new Color3(0.45, 0.55, 0.8);
    moon.specular = new Color3(0.1, 0.12, 0.18);
    moon.intensity = 0.9;
    moon.range = 9;
    this.moon = moon;

    // Flickering fluorescent tube in the corridor.
    const cx = 3.2;
    const cz = (CORR.z0 + CORR.z1) / 2;
    const tube = CreateBox("tube-light", { width: 1.2, height: 0.05, depth: 0.12 }, this.scene);
    tube.position.set(cx, H - 0.04, cz);
    const tubeMat = new StandardMaterial("mat-tube", this.scene);
    tubeMat.emissiveColor = new Color3(0.85, 0.95, 0.85);
    tubeMat.disableLighting = true;
    tube.material = tubeMat;
    tube.isPickable = false;

    const light = new PointLight("corridor-light", new Vector3(cx, H - 0.25, cz), this.scene);
    light.diffuse = new Color3(0.78, 0.9, 0.8);
    light.specular = new Color3(0.2, 0.25, 0.2);
    light.range = 8;
    light.intensity = 0.7;
    this.flickerLights.push({ light, tube, baseIntensity: 0.7, timer: 0 });
    this.humSources.push(light.position.clone());
  }

  private buildShell(): void {
    // Floor and ceiling slabs (one each covering room + corridor).
    const fx0 = CORR.x0 - WALL_T;
    const fx1 = CORR.x1 + WALL_T;
    const fz0 = ROOM.z0 - WALL_T;
    const fz1 = CORR.z1 + WALL_T;
    const fw = fx1 - fx0;
    const fd = fz1 - fz0;
    const center = new Vector3((fx0 + fx1) / 2, 0, (fz0 + fz1) / 2);
    // One floor texture repeat = 4 tiles = 2.4 m (60 cm tiles).
    this.box(
      "floor",
      center.add(new Vector3(0, -0.1, 0)),
      new Vector3(fw, 0.2, fd),
      this.mat("floor", fw / 2.4, fd / 2.4, undefined, 0.25),
    );
    this.box(
      "ceiling",
      center.add(new Vector3(0, H + 0.1, 0)),
      new Vector3(fw, 0.2, fd),
      this.mat("ceiling", fw / 1.2, fd / 1.2),
    );

    // --- Patient room
    this.wallX("room-south", ROOM.x0 - WALL_T, ROOM.x1 + WALL_T, ROOM.z0 - WALL_T / 2);
    this.wallZ("room-east", ROOM.z0, ROOM.z1, ROOM.x1 + WALL_T / 2);
    this.buildWindowWall();

    // Shared wall (room north / corridor south) with the door gap.
    const zMid = ROOM.z1 + WALL_T / 2;
    this.wallX("shared-left", CORR.x0 - WALL_T, DOOR_GAP.x0, zMid);
    this.wallX("shared-right", DOOR_GAP.x1, CORR.x1 + WALL_T, zMid);
    this.wallX("shared-lintel", DOOR_GAP.x0, DOOR_GAP.x1, zMid, DOOR_GAP.height, H);
    // Door frame trim.
    const trim = this.mat("plain", 1, 1, new Color3(0.16, 0.17, 0.16), 0.2);
    this.box(
      "frame-l",
      new Vector3(DOOR_GAP.x0 - 0.03, DOOR_GAP.height / 2, zMid),
      new Vector3(0.06, DOOR_GAP.height, WALL_T + 0.04),
      trim,
    );
    this.box(
      "frame-r",
      new Vector3(DOOR_GAP.x1 + 0.03, DOOR_GAP.height / 2, zMid),
      new Vector3(0.06, DOOR_GAP.height, WALL_T + 0.04),
      trim,
    );
    this.box(
      "frame-t",
      new Vector3((DOOR_GAP.x0 + DOOR_GAP.x1) / 2, DOOR_GAP.height + 0.03, zMid),
      new Vector3(DOOR_GAP.x1 - DOOR_GAP.x0 + 0.12, 0.06, WALL_T + 0.04),
      trim,
    );

    // --- Corridor
    this.wallX("corr-north", CORR.x0 - WALL_T, CORR.x1 + WALL_T, CORR.z1 + WALL_T / 2);
    this.wallZ("corr-west", CORR.z0, CORR.z1, CORR.x0 - WALL_T / 2);
    this.wallZ("corr-east", CORR.z0, CORR.z1, CORR.x1 + WALL_T / 2);
    // Room west wall beyond the room footprint isn't needed: the corridor's south wall covers it.
  }

  /** West wall of the room with a boarded-up window opening. */
  private buildWindowWall(): void {
    const x = ROOM.x0 - WALL_T / 2;
    const win = { z0: -1.3, z1: 0.1, y0: 1.1, y1: 2.3 };
    // Static shadow map for the moonlight, rendered once: the wall shapes the
    // window opening and the planks cut it into stripes, at no per-frame cost.
    const moonShadows = new ShadowGenerator(1024, this.moon as SpotLight);
    moonShadows.usePercentageCloserFiltering = true;
    const map = moonShadows.getShadowMap();
    if (map) map.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    const seg = (name: string, z0: number, z1: number, y0: number, y1: number) => {
      const len = z1 - z0;
      const h = y1 - y0;
      const wall = this.box(
        name,
        new Vector3(x, (y0 + y1) / 2, (z0 + z1) / 2),
        new Vector3(WALL_T, h, len),
        this.mat("wall", len / H, h / H),
        { alongZ: true },
      );
      moonShadows.addShadowCaster(wall);
    };
    seg("room-west-a", ROOM.z0, win.z0, 0, H);
    seg("room-west-b", win.z1, ROOM.z1, 0, H);
    seg("room-west-sill", win.z0, win.z1, 0, win.y0);
    seg("room-west-head", win.z0, win.z1, win.y1, H);

    // Planks nailed across the opening. Gaps let the moonlight through in stripes.
    const wood = this.mat("wood", 1, 0.25);
    const planks = [
      { y: 1.25, tilt: 0.06 },
      { y: 1.55, tilt: -0.04 },
      { y: 1.88, tilt: 0.09 },
      { y: 2.17, tilt: -0.07 },
    ];
    planks.forEach((p, i) => {
      const plank = this.box(
        `plank-${i}`,
        new Vector3(x + 0.13, p.y, (win.z0 + win.z1) / 2),
        new Vector3(0.04, 0.17, win.z1 - win.z0 + 0.3),
        wood,
        { castShadow: true },
      );
      plank.unfreezeWorldMatrix();
      plank.rotation.x = p.tilt;
      plank.freezeWorldMatrix();
      moonShadows.addShadowCaster(plank);
    });
    // Black backing outside so the window never shows the skybox.
    const outside = this.mat("plain", 1, 1, new Color3(0.01, 0.012, 0.02), 0);
    this.box(
      "window-void",
      new Vector3(x - 0.6, (win.y0 + win.y1) / 2, (win.z0 + win.z1) / 2),
      new Vector3(0.05, 2, 2.4),
      outside,
      { collide: false },
    );
  }

  private buildRoomProps(): void {
    const metal = this.mat("plain", 1, 1, new Color3(0.28, 0.29, 0.28), 0.35);
    const fabric = this.mat("fabric");
    const wood = this.mat("wood");

    // Hospital bed against the east wall.
    const bx = ROOM.x1 - 0.55;
    const bz = -0.6;
    this.box("bed-mattress", new Vector3(bx, 0.55, bz), new Vector3(0.9, 0.16, 2.0), fabric, {
      castShadow: true,
    });
    this.box("bed-frame", new Vector3(bx, 0.42, bz), new Vector3(0.95, 0.08, 2.05), metal, {
      castShadow: true,
      collide: false,
    });
    this.box("bed-pillow", new Vector3(bx, 0.68, bz - 0.8), new Vector3(0.6, 0.1, 0.35), fabric, {
      collide: false,
      castShadow: true,
    });
    this.box("bed-head", new Vector3(bx, 0.75, bz - 1.02), new Vector3(0.95, 0.75, 0.04), metal, {
      castShadow: true,
    });
    this.box("bed-foot", new Vector3(bx, 0.6, bz + 1.02), new Vector3(0.95, 0.45, 0.04), metal, {
      castShadow: true,
    });
    for (const [dx, dz] of [
      [-0.43, -0.98],
      [0.43, -0.98],
      [-0.43, 0.98],
      [0.43, 0.98],
    ]) {
      this.box(
        "bed-leg",
        new Vector3(bx + dx, 0.19, bz + dz),
        new Vector3(0.05, 0.38, 0.05),
        metal,
        { collide: false, castShadow: true },
      );
    }
    // The bed's collision is a single invisible block, so the player can't slip between the legs.
    const bedCol = this.box(
      "bed-collider",
      new Vector3(bx, 0.4, bz),
      new Vector3(0.95, 0.8, 2.05),
      metal,
    );
    bedCol.isVisible = false;

    // Restraint straps (narrative detail).
    const strap = this.mat("plain", 1, 1, new Color3(0.22, 0.17, 0.12), 0.1);
    for (const dz of [-0.3, 0.45]) {
      this.box("strap", new Vector3(bx, 0.64, bz + dz), new Vector3(0.94, 0.02, 0.08), strap, {
        collide: false,
      });
    }

    // Bedside cabinet.
    this.box(
      "cabinet",
      new Vector3(bx - 0.15, 0.35, bz + 1.45),
      new Vector3(0.45, 0.7, 0.4),
      wood,
      { castShadow: true },
    );
    // Overturned chair in the middle of the room.
    const chairSeat = this.box(
      "chair-seat",
      new Vector3(-0.6, 0.22, 0.7),
      new Vector3(0.45, 0.04, 0.45),
      wood,
      { castShadow: true, collide: false },
    );
    chairSeat.unfreezeWorldMatrix();
    chairSeat.rotation.set(0.2, 0.7, 1.35);
    chairSeat.freezeWorldMatrix();
    const chairBack = this.box(
      "chair-back",
      new Vector3(-0.85, 0.25, 0.95),
      new Vector3(0.45, 0.5, 0.04),
      wood,
      { castShadow: true, collide: false },
    );
    chairBack.unfreezeWorldMatrix();
    chairBack.rotation.set(1.4, 0.7, 0.1);
    chairBack.freezeWorldMatrix();
    this.box(
      "chair-collider",
      new Vector3(-0.7, 0.3, 0.8),
      new Vector3(0.6, 0.6, 0.6),
      wood,
    ).isVisible = false;

    // Ceiling lamp with no power (hints at the power puzzle to come).
    const lamp = CreateCylinder(
      "room-lamp",
      { height: 0.08, diameterTop: 0.25, diameterBottom: 0.45, tessellation: 16 },
      this.scene,
    );
    lamp.position.set(0, H - 0.05, 0);
    lamp.material = metal;
    lamp.isPickable = false;
  }

  private buildCorridorProps(): void {
    const metal = this.mat("plain", 1, 1, new Color3(0.3, 0.31, 0.3), 0.35);
    const fabric = this.mat("fabric");

    // Abandoned gurney under the light.
    const gx = 4.6;
    const gz = CORR.z1 - 0.55;
    this.box("gurney-top", new Vector3(gx, 0.82, gz), new Vector3(1.9, 0.06, 0.6), metal, {
      castShadow: true,
      collide: false,
    });
    this.box(
      "gurney-sheet",
      new Vector3(gx + 0.15, 0.87, gz),
      new Vector3(1.4, 0.04, 0.62),
      fabric,
      { castShadow: true, collide: false },
    );
    for (const [dx, dz] of [
      [-0.85, -0.25],
      [0.85, -0.25],
      [-0.85, 0.25],
      [0.85, 0.25],
    ]) {
      this.box(
        "gurney-leg",
        new Vector3(gx + dx, 0.4, gz + dz),
        new Vector3(0.04, 0.8, 0.04),
        metal,
        { castShadow: true, collide: false },
      );
    }
    this.box(
      "gurney-collider",
      new Vector3(gx, 0.45, gz),
      new Vector3(1.9, 0.9, 0.6),
      metal,
    ).isVisible = false;

    // Light switch next to the patient-room door (corridor side): dead for now.
    const plate = this.box(
      "switch",
      new Vector3(DOOR_GAP.x1 + 0.3, 1.3, CORR.z0 + 0.01),
      new Vector3(0.09, 0.13, 0.02),
      this.mat("plain", 1, 1, new Color3(0.55, 0.53, 0.47), 0.3),
      { collide: false },
    );
    const sw: Interactable = {
      prompt: () => t("prompt.switch"),
      interact: () => {
        this.hooks.onSwitchFlipped(plate.position.clone());
        this.hooks.onMessage(t("msg.switchDead"));
      },
    };
    makeInteractable(plate, sw);

    // Signage over the ward exit at the east end.
    const sign = this.mat("plain", 1, 1, new Color3(0.35, 0.08, 0.06), 0.1);
    this.box(
      "exit-sign",
      new Vector3(CORR.x1 - 0.02, 2.45, (CORR.z0 + CORR.z1) / 2),
      new Vector3(0.03, 0.18, 0.6),
      sign,
      { collide: false },
    );
  }

  private buildDoors(): void {
    const doorMat = this.mat("door", 1, 1);
    const handleMat = this.mat("plain", 1, 1, new Color3(0.55, 0.52, 0.45), 0.6);
    const zMid = ROOM.z1 + WALL_T / 2;

    // Patient room door: hinged at the left of the gap, swings out into the corridor (+z).
    this.doors.push(
      new DoorController(
        this.scene,
        {
          name: "room-door",
          hinge: new Vector3(DOOR_GAP.x0 + 0.02, 0, zMid),
          width: DOOR_GAP.x1 - DOOR_GAP.x0 - 0.04,
          height: DOOR_GAP.height - 0.02,
          closedYaw: 0,
          swing: 1,
          material: doorMat,
          handleMaterial: handleMat,
        },
        this.hooks,
      ),
    );

    // Ward exit at the corridor's east end: locked (future key puzzle).
    this.doors.push(
      new DoorController(
        this.scene,
        {
          name: "ward-exit",
          hinge: new Vector3(CORR.x1 - 0.03, 0, CORR.z0 + 0.6),
          width: 1.2,
          height: 2.1,
          closedYaw: Math.PI / 2,
          swing: 1,
          material: doorMat,
          handleMaterial: handleMat,
          locked: true,
        },
        this.hooks,
      ),
    );

    for (const d of this.doors) {
      this.shadows.addShadowCaster(d.panel, true);
      d.panel.receiveShadows = true;
    }
  }

  /** Fluorescent flicker: long steady stretches broken by quick stutters. */
  update(dt: number): void {
    for (const f of this.flickerLights) {
      f.timer -= dt;
      if (f.timer > 0) continue;
      const stutter = Math.random() < 0.3;
      const on = !stutter || Math.random() < 0.4;
      const level = on ? f.baseIntensity * (0.85 + Math.random() * 0.15) : f.baseIntensity * 0.05;
      f.light.intensity = level;
      (f.tube.material as StandardMaterial).emissiveColor.set(
        0.85 * (level / f.baseIntensity),
        0.95 * (level / f.baseIntensity),
        0.85 * (level / f.baseIntensity),
      );
      f.timer = stutter ? 0.03 + Math.random() * 0.09 : 0.6 + Math.random() * 3.5;
    }
  }

  isInCorridor(p: Vector3): boolean {
    return p.z > CORR.z0 + 0.3 && p.x > CORR.x0 && p.x < CORR.x1;
  }
}
