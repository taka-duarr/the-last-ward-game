import type { Material } from "@babylonjs/core/Materials/material";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { DOOR, PLAYER } from "../config/tuning";
import { t } from "../i18n";
import { type Interactable, makeInteractable } from "../systems/Interactable";
import { DoorState, isInSwingArc } from "./DoorState";

export interface DoorOptions {
  name: string;
  /** World position of the hinge, at floor level. */
  hinge: Vector3;
  width: number;
  height: number;
  /** Yaw of the closed door: the panel extends from the hinge along this heading. 0 = +x. */
  closedYaw: number;
  /** +1 or -1: which side the door swings toward. */
  swing: 1 | -1;
  material: Material;
  handleMaterial: Material;
  locked?: boolean;
}

export interface DoorCallbacks {
  /** Player position, used to stop the door swinging into the player. */
  getPlayerPosition: () => Vector3;
  onSound: (kind: "open" | "close" | "locked", position: Vector3) => void;
  onMessage: (text: string) => void;
}

/**
 * Hinged door: a pivot node at the hinge rotates the panel.
 * The panel keeps `checkCollisions`, so the player collides with it in any position.
 */
export class DoorController implements Interactable {
  readonly state: DoorState;
  readonly panel: Mesh;
  private readonly pivot: TransformNode;

  constructor(
    scene: Scene,
    private readonly opts: DoorOptions,
    private readonly callbacks: DoorCallbacks,
  ) {
    this.state = new DoorState(DOOR, { locked: opts.locked });
    this.pivot = new TransformNode(`${opts.name}-pivot`, scene);
    this.pivot.position.copyFrom(opts.hinge);

    const thickness = 0.05;
    this.panel = CreateBox(
      `${opts.name}-panel`,
      { width: opts.width, height: opts.height, depth: thickness },
      scene,
    );
    this.panel.parent = this.pivot;
    this.panel.position.set(opts.width / 2, opts.height / 2, 0);
    this.panel.material = opts.material;
    this.panel.checkCollisions = true;

    // Handle on both faces, near the free edge.
    for (const side of [1, -1]) {
      const handle = CreateCylinder(
        `${opts.name}-handle`,
        { height: 0.12, diameter: 0.025, tessellation: 8 },
        scene,
      );
      handle.parent = this.panel;
      handle.rotation.z = Math.PI / 2;
      handle.position.set(opts.width / 2 - 0.12, -0.05, side * 0.06);
      handle.material = opts.handleMaterial;
      handle.isPickable = true;
    }

    makeInteractable(this.panel, this);
    this.applyRotation();
  }

  get position(): Vector3 {
    return this.panel.getAbsolutePosition();
  }

  prompt(): string {
    if (this.state.locked && !this.state.isOpenOrOpening) return t("prompt.doorLocked");
    return this.state.isOpenOrOpening ? t("prompt.doorClose") : t("prompt.doorOpen");
  }

  interact(): void {
    const result = this.state.toggle(this.isPlayerInSwingArc());
    const at = this.position;
    switch (result) {
      case "opening":
        this.callbacks.onSound("open", at);
        break;
      case "closing":
        this.callbacks.onSound("close", at);
        break;
      case "locked":
        this.callbacks.onSound("locked", at);
        this.callbacks.onMessage(t("msg.doorLocked"));
        break;
      case "blocked":
        this.callbacks.onMessage(t("msg.doorBlocked"));
        break;
    }
  }

  update(dt: number): void {
    this.state.update(dt);
    this.applyRotation();
  }

  private isPlayerInSwingArc(): boolean {
    const p = this.callbacks.getPlayerPosition();
    // Express the player position in the door's local frame (closed direction = +x).
    const dx = p.x - this.opts.hinge.x;
    const dz = p.z - this.opts.hinge.z;
    const c = Math.cos(this.opts.closedYaw);
    const s = Math.sin(this.opts.closedYaw);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    return isInSwingArc(
      lx,
      lz,
      this.opts.width,
      this.opts.swing * DOOR.openAngle,
      PLAYER.ellipsoid.x + 0.05,
    );
  }

  /**
   * Babylon is left-handed: rotation.y = θ turns +x toward -z.
   * Headings here are measured from +x toward +z, hence the negation.
   */
  private applyRotation(): void {
    const heading = this.opts.closedYaw + this.opts.swing * this.state.angle;
    this.pivot.rotation.y = -heading;
  }
}
