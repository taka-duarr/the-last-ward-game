import { DOOR } from "../config/tuning";

/**
 * Whether a circle (the player, radius `r`) at offset (px, pz) from the hinge
 * overlaps the pie slice a door of length `width` sweeps from angle 0 to `openAngle`.
 * Angles are measured in the x/z plane from the door's closed direction (+x local)
 * toward its open direction. `openAngle` may be negative for doors swinging the other way.
 */
export function isInSwingArc(
  px: number,
  pz: number,
  width: number,
  openAngle: number,
  r: number,
): boolean {
  const dist = Math.hypot(px, pz);
  if (dist > width + r) return false;
  if (dist <= r) return true;
  const sign = openAngle < 0 ? -1 : 1;
  const phi = Math.atan2(pz * sign, px); // mirror so the sweep is always positive
  const margin = Math.asin(Math.min(1, r / dist));
  return phi >= -margin && phi <= Math.abs(openAngle) + margin;
}

export type DoorPhase = "closed" | "opening" | "open" | "closing";

export interface DoorConfig {
  openAngle: number;
  swingSpeed: number;
}

/**
 * Pure door state machine. The visual controller reads `angle` every frame.
 * A door can be locked; a locked door refuses to open (for future key puzzles).
 */
export class DoorState {
  private _angle = 0;
  private _phase: DoorPhase = "closed";
  locked: boolean;

  constructor(
    private readonly config: DoorConfig = DOOR,
    options: { locked?: boolean } = {},
  ) {
    this.locked = options.locked ?? false;
  }

  get angle(): number {
    return this._angle;
  }

  get phase(): DoorPhase {
    return this._phase;
  }

  /** True while open or opening (the target is "open"). */
  get isOpenOrOpening(): boolean {
    return this._phase === "open" || this._phase === "opening";
  }

  /**
   * Request a toggle.
   * @param blocked whether the player stands in the door's swing arc. The door
   *   refuses to move in that case, so it can never trap the player inside its collider.
   * @returns the result so the caller can play the right sound / prompt
   */
  toggle(blocked = false): "opening" | "closing" | "locked" | "blocked" {
    if (this.isOpenOrOpening) {
      if (blocked) return "blocked";
      this._phase = "closing";
      return "closing";
    }
    if (this.locked) return "locked";
    if (blocked) return "blocked";
    this._phase = "opening";
    return "opening";
  }

  update(dt: number): void {
    const step = this.config.swingSpeed * dt;
    if (this._phase === "opening") {
      this._angle = Math.min(this.config.openAngle, this._angle + step);
      if (this._angle >= this.config.openAngle) this._phase = "open";
    } else if (this._phase === "closing") {
      this._angle = Math.max(0, this._angle - step);
      if (this._angle <= 0) this._phase = "closed";
    }
  }
}
