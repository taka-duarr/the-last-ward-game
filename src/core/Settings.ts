export interface SettingsValues {
  /** 0.2 – 3.0, 1 = default */
  sensitivity: number;
  invertY: boolean;
  /** 0.5 – 1.8, 1 = default exposure */
  brightness: number;
  /** 0 – 1 */
  volume: number;
}

const STORAGE_KEY = "tlw.settings.v1";

export const DEFAULT_SETTINGS: SettingsValues = {
  sensitivity: 1,
  invertY: false,
  brightness: 1,
  volume: 0.8,
};

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

/** Validate untrusted stored data; anything invalid falls back to defaults. */
export function sanitizeSettings(raw: unknown): SettingsValues {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    sensitivity: clamp(o.sensitivity, 0.2, 3, DEFAULT_SETTINGS.sensitivity),
    invertY: typeof o.invertY === "boolean" ? o.invertY : DEFAULT_SETTINGS.invertY,
    brightness: clamp(o.brightness, 0.5, 1.8, DEFAULT_SETTINGS.brightness),
    volume: clamp(o.volume, 0, 1, DEFAULT_SETTINGS.volume),
  };
}

/**
 * Player settings, persisted in localStorage (small, synchronous, fine for preferences).
 * Save-game data will use IndexedDB later (see docs/DESIGN.md).
 */
export class Settings {
  values: SettingsValues;
  private readonly listeners: Array<(v: SettingsValues) => void> = [];

  constructor() {
    this.values = Settings.load();
  }

  static load(): SettingsValues {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return sanitizeSettings(raw ? JSON.parse(raw) : {});
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  update(patch: Partial<SettingsValues>): void {
    this.values = sanitizeSettings({ ...this.values, ...patch });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
    } catch {
      // Storage may be unavailable (private mode, quota). Settings still apply for this session.
    }
    for (const l of this.listeners) l(this.values);
  }

  onChange(listener: (v: SettingsValues) => void): void {
    this.listeners.push(listener);
  }
}
