import { describe, expect, it } from "vitest";
import { BatteryModel } from "../src/player/BatteryModel";

const cfg = { maxCharge: 100, drainPerSecond: 10, lowThreshold: 20 };

describe("BatteryModel", () => {
  it("only drains while on", () => {
    const b = new BatteryModel(cfg);
    b.update(5);
    expect(b.current).toBe(100);
    b.toggle();
    b.update(5);
    expect(b.current).toBe(50);
  });

  it("reports low charge below the threshold", () => {
    const b = new BatteryModel(cfg);
    b.toggle();
    b.update(8.5);
    expect(b.isLow).toBe(true);
  });

  it("switches off when empty and refuses to turn back on", () => {
    const b = new BatteryModel(cfg);
    b.toggle();
    b.update(20);
    expect(b.isEmpty).toBe(true);
    expect(b.isOn).toBe(false);
    expect(b.toggle()).toBe(false);
  });

  it("recharges up to max and ignores negative amounts", () => {
    const b = new BatteryModel(cfg);
    b.toggle();
    b.update(9); // 100 - 90 = 10
    b.recharge(50);
    expect(b.current).toBe(60);
    b.recharge(500);
    expect(b.current).toBe(100);
    b.recharge(-30);
    expect(b.current).toBe(100);
  });
});
