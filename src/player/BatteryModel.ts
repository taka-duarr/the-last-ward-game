import { FLASHLIGHT } from "../config/tuning";

export interface BatteryConfig {
  maxCharge: number;
  drainPerSecond: number;
  lowThreshold: number;
}

/** Pure flashlight battery logic. */
export class BatteryModel {
  private charge: number;
  private on = false;

  constructor(private readonly config: BatteryConfig = FLASHLIGHT) {
    this.charge = config.maxCharge;
  }

  get current(): number {
    return this.charge;
  }

  get ratio(): number {
    return this.charge / this.config.maxCharge;
  }

  get isOn(): boolean {
    return this.on;
  }

  get isLow(): boolean {
    return this.charge > 0 && this.charge <= this.config.lowThreshold;
  }

  get isEmpty(): boolean {
    return this.charge <= 0;
  }

  /** Toggle the flashlight. Returns the new on-state. An empty battery cannot be turned on. */
  toggle(): boolean {
    if (this.on) {
      this.on = false;
    } else if (!this.isEmpty) {
      this.on = true;
    }
    return this.on;
  }

  update(dt: number): void {
    if (!this.on) return;
    this.charge = Math.max(0, this.charge - this.config.drainPerSecond * dt);
    if (this.charge === 0) this.on = false;
  }

  /** Insert a spare battery. Charge is capped at max. */
  recharge(amount: number): void {
    this.charge = Math.min(this.config.maxCharge, this.charge + Math.max(0, amount));
  }
}
