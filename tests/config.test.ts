import { describe, expect, it } from "vitest";
import { actionForCode, DEFAULT_BINDINGS, RESERVED_CODES } from "../src/config/controls";
import { DEFAULT_SETTINGS, sanitizeSettings } from "../src/core/Settings";
import en from "../src/i18n/en.json";
import id from "../src/i18n/id.json";
import { detectLocale, setLocale, t } from "../src/i18n/index";

describe("controls", () => {
  it("maps physical keys to actions", () => {
    expect(actionForCode("KeyW")).toBe("forward");
    expect(actionForCode("KeyC")).toBe("crouch");
    expect(actionForCode("KeyQ")).toBeUndefined();
  });

  it("never binds browser-reserved keys (Ctrl+W closes the tab, Esc releases the mouse)", () => {
    const bound = Object.values(DEFAULT_BINDINGS).flat();
    for (const code of RESERVED_CODES) expect(bound).not.toContain(code);
  });

  it("has no key bound to two actions", () => {
    const bound = Object.values(DEFAULT_BINDINGS).flat();
    expect(new Set(bound).size).toBe(bound.length);
  });
});

describe("settings", () => {
  it("falls back to defaults for missing or corrupt data", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings("garbage")).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ sensitivity: "fast", volume: Number.NaN })).toEqual(DEFAULT_SETTINGS);
  });

  it("clamps out-of-range values", () => {
    const s = sanitizeSettings({ sensitivity: 99, volume: -1, brightness: 0 });
    expect(s.sensitivity).toBe(3);
    expect(s.volume).toBe(0);
    expect(s.brightness).toBe(0.5);
  });
});

describe("i18n", () => {
  it("has an Indonesian string for every English key", () => {
    expect(Object.keys(id).sort()).toEqual(Object.keys(en).sort());
  });

  it("detects the locale from the query string, defaulting to English", () => {
    expect(detectLocale("?lang=id")).toBe("id");
    expect(detectLocale("?lang=fr")).toBe("en");
    expect(detectLocale("")).toBe("en");
  });

  it("translates and switches locale", () => {
    setLocale("id");
    expect(t("msg.doorLocked")).toBe("Terkunci.");
    setLocale("en");
    expect(t("msg.doorLocked")).toBe("It's locked.");
  });
});
