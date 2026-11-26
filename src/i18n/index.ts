import en from "./en.json";
import id from "./id.json";

export type Locale = "en" | "id";
export type StringKey = keyof typeof en;

const tables: Record<Locale, Partial<Record<StringKey, string>>> = { en, id };

let current: Locale = "en";

export function setLocale(locale: Locale): void {
  current = locale;
}

export function getLocale(): Locale {
  return current;
}

/** Pick the locale from `?lang=` (English is the default release language). */
export function detectLocale(search: string): Locale {
  const lang = new URLSearchParams(search).get("lang");
  return lang === "id" ? "id" : "en";
}

/**
 * Translate a key. Falls back to English, then to the key itself, so a missing
 * translation never shows an empty string. `{name}` placeholders are replaced from `params`.
 */
export function t(key: StringKey, params: Record<string, string | number> = {}): string {
  const raw = tables[current][key] ?? en[key] ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in params ? String(params[name]) : `{${name}}`,
  );
}
