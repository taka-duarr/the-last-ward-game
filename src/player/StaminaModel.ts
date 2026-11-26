import { STAMINA } from "../config/tuning";

export interface StaminaConfig {
  max: number;
  drainPerSecond: number;
  regenPerSecond: number;
  regenDelay: number;
  exhaustedRecoverThreshold: number;
}

/**
 * Pure stamina logic (no Babylon dependency) so it can be unit tested.
 * Sprinting drains stamina; hitting zero locks sprint until stamina recovers
 * past a threshold, so the player cannot stutter-sprint at 1%.
 */
export class StaminaModel {
  private value: number;
  private regenCooldown = 0;
  private exhausted = false;

  constructor(private readonly config: StaminaConfig = STAMINA) {
    this.value = config.max;
  }

  get current(): number {
    return this.value;
  }

  get ratio(): number {
    return this.value / this.config.max;
  }

  get isExhausted(): boolean {
    return this.exhausted;
  }

  /** Whether the player may sprint this frame. */
  canSprint(): boolean {
    return !this.exhausted && this.value > 0;
  }

  /**
   * Advance the simulation.
   * @param dt seconds since last update
   * @param sprinting whether the player is actively sprinting (moving + sprint held + allowed)
   */
  update(dt: number, sprinting: boolean): void {
    const c = this.config;
    if (sprinting && this.canSprint()) {
      this.value = Math.max(0, this.value - c.drainPerSecond * dt);
      this.regenCooldown = c.regenDelay;
      if (this.value === 0) this.exhausted = true;
      return;
    }

    if (this.regenCooldown > 0) {
      this.regenCooldown = Math.max(0, this.regenCooldown - dt);
      return;
    }

    this.value = Math.min(c.max, this.value + c.regenPerSecond * dt);
    if (this.exhausted && this.value >= c.exhaustedRecoverThreshold) {
      this.exhausted = false;
    }
  }
}
