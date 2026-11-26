/**
 * Gameplay tuning values. Keep magic numbers here so they can be balanced
 * (and later exposed to difficulty presets) without touching system code.
 * Units: metres, seconds, radians.
 */
export const PLAYER = {
  eyeHeightStanding: 1.65,
  eyeHeightCrouching: 1.0,
  crouchTransitionSpeed: 6,
  /** Collision ellipsoid radii (x, y, z). y is half the body height. */
  ellipsoid: { x: 0.3, y: 0.85, z: 0.3 },
  walkSpeed: 2.2,
  sprintSpeed: 4.2,
  crouchSpeed: 1.1,
  acceleration: 12,
  gravity: 9.81,
  maxPitch: Math.PI / 2 - 0.05,
} as const;

export const STAMINA = {
  max: 100,
  drainPerSecond: 22,
  regenPerSecond: 14,
  /** Delay after sprinting stops before regen starts. */
  regenDelay: 1.0,
  /** After full exhaustion, sprint is locked until stamina reaches this value. */
  exhaustedRecoverThreshold: 30,
} as const;

export const FLASHLIGHT = {
  maxCharge: 100,
  /** Charge lost per second while on. ~4 minutes of continuous use. */
  drainPerSecond: 0.42,
  /** Below this charge the beam flickers and dims. */
  lowThreshold: 20,
  intensity: 3.2,
  range: 18,
  /** Full cone angle. Wide cone + high exponent = bright core with a soft, fading edge. */
  angle: Math.PI / 2.3,
  exponent: 14,
} as const;

export const INTERACTION = {
  range: 2.2,
} as const;

export const DOOR = {
  openAngle: Math.PI / 2 - 0.12,
  /** Radians per second. */
  swingSpeed: 2.1,
} as const;

export const FOOTSTEPS = {
  strideWalk: 0.75,
  strideSprint: 1.05,
  strideCrouch: 0.6,
} as const;
