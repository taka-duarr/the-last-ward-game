import { describe, expect, it } from "vitest";
import { DoorState, isInSwingArc } from "../src/environment/DoorState";

const cfg = { openAngle: Math.PI / 2, swingSpeed: Math.PI / 2 }; // opens fully in 1 s

describe("DoorState", () => {
  it("opens and closes over time", () => {
    const d = new DoorState(cfg);
    expect(d.toggle()).toBe("opening");
    d.update(0.5);
    expect(d.phase).toBe("opening");
    d.update(0.6);
    expect(d.phase).toBe("open");
    expect(d.angle).toBeCloseTo(Math.PI / 2);
    expect(d.toggle()).toBe("closing");
    d.update(2);
    expect(d.phase).toBe("closed");
    expect(d.angle).toBe(0);
  });

  it("can be reversed mid-swing", () => {
    const d = new DoorState(cfg);
    d.toggle();
    d.update(0.5);
    expect(d.toggle()).toBe("closing");
    d.update(0.5);
    expect(d.phase).toBe("closed");
  });

  it("refuses to open when locked, opens once unlocked", () => {
    const d = new DoorState(cfg, { locked: true });
    expect(d.toggle()).toBe("locked");
    expect(d.phase).toBe("closed");
    d.locked = false;
    expect(d.toggle()).toBe("opening");
  });

  it("refuses to move while the player blocks the swing", () => {
    const d = new DoorState(cfg);
    expect(d.toggle(true)).toBe("blocked");
    expect(d.phase).toBe("closed");
    d.toggle();
    d.update(1);
    expect(d.toggle(true)).toBe("blocked");
    expect(d.phase).toBe("open");
  });
});

describe("isInSwingArc", () => {
  const w = 1;
  const r = 0.3;

  it("detects a player inside the swept quarter circle", () => {
    expect(isInSwingArc(0.5, 0.5, w, Math.PI / 2, r)).toBe(true);
  });

  it("ignores a player on the other side of the door", () => {
    expect(isInSwingArc(0.5, -0.6, w, Math.PI / 2, r)).toBe(false);
  });

  it("ignores a player beyond the door's reach", () => {
    expect(isInSwingArc(1.5, 0.5, w, Math.PI / 2, r)).toBe(false);
  });

  it("counts a player whose body overlaps the arc edge", () => {
    // Centre slightly behind the closed position, but within radius.
    expect(isInSwingArc(0.6, -0.1, w, Math.PI / 2, r)).toBe(true);
  });

  it("mirrors correctly for doors swinging the other way", () => {
    expect(isInSwingArc(0.5, -0.5, w, -Math.PI / 2, r)).toBe(true);
    expect(isInSwingArc(0.5, 0.6, w, -Math.PI / 2, r)).toBe(false);
  });
});
