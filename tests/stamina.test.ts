import { describe, expect, it } from "vitest";
import { StaminaModel } from "../src/player/StaminaModel";

const cfg = {
  max: 100,
  drainPerSecond: 50,
  regenPerSecond: 20,
  regenDelay: 1,
  exhaustedRecoverThreshold: 30,
};

describe("StaminaModel", () => {
  it("starts full and drains while sprinting", () => {
    const s = new StaminaModel(cfg);
    expect(s.current).toBe(100);
    s.update(1, true);
    expect(s.current).toBe(50);
  });

  it("waits for the regen delay before recovering", () => {
    const s = new StaminaModel(cfg);
    s.update(1, true); // 50
    s.update(0.5, false); // still in delay
    expect(s.current).toBe(50);
    s.update(0.5, false); // delay finished
    s.update(1, false);
    expect(s.current).toBe(70);
  });

  it("locks sprint after exhaustion until the recovery threshold", () => {
    const s = new StaminaModel(cfg);
    s.update(2, true);
    expect(s.current).toBe(0);
    expect(s.isExhausted).toBe(true);
    expect(s.canSprint()).toBe(false);

    s.update(1, false); // delay
    s.update(1, false); // 20
    expect(s.canSprint()).toBe(false);
    s.update(0.5, false); // 30 -> recovered
    expect(s.isExhausted).toBe(false);
    expect(s.canSprint()).toBe(true);
  });

  it("does not drain when sprint is not allowed", () => {
    const s = new StaminaModel(cfg);
    s.update(2, true);
    s.update(0.1, true); // exhausted: no further drain, and no regen delay reset loop
    expect(s.current).toBe(0);
  });

  it("never exceeds max", () => {
    const s = new StaminaModel(cfg);
    s.update(100, false);
    expect(s.current).toBe(100);
  });
});
