import type { Settings } from "../core/Settings";
import { t } from "../i18n";
import { el } from "./HUD";

/** Title overlay. The click on it is the user gesture that unlocks audio and pointer lock. */
export class StartScreen {
  readonly root: HTMLElement;

  constructor(parent: HTMLElement, onStart: () => void) {
    this.root = el("div", "overlay start-screen");
    const title = el("h1", "title", t("title"));
    const tagline = el("p", "tagline", t("tagline"));
    const button = el("button", "start-button", t("start.prompt"));
    button.type = "button";
    const hint = el("p", "hint", t("start.headphones"));
    const controls = el("p", "controls", t("start.controls"));
    this.root.append(title, tagline, button, hint, controls);
    parent.append(this.root);

    button.addEventListener("click", onStart);
    button.focus();
  }

  setLoading(loading: boolean): void {
    const b = this.root.querySelector("button");
    if (b) b.disabled = loading;
  }

  hide(): void {
    this.root.classList.add("hidden");
  }
}

/**
 * Pause menu with accessibility settings. It appears whenever pointer lock is
 * released (Esc, alt-tab, ...). Resume re-requests the lock from a click.
 */
export class PauseMenu {
  readonly root: HTMLElement;
  private readonly status: HTMLElement;

  constructor(parent: HTMLElement, settings: Settings, onResume: () => void) {
    this.root = el("div", "overlay pause-menu hidden");
    const panel = el("div", "panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", t("pause.title"));
    const title = el("h2", undefined, t("pause.title"));
    const resume = el("button", "primary", t("pause.resume"));
    resume.type = "button";
    resume.addEventListener("click", onResume);
    this.status = el("p", "hint", t("pause.resumeHint"));

    const v = settings.values;
    const form = el("div", "settings");
    form.append(
      slider(t("settings.sensitivity"), 0.2, 3, 0.05, v.sensitivity, (x) =>
        settings.update({ sensitivity: x }),
      ),
      slider(t("settings.brightness"), 0.5, 1.8, 0.05, v.brightness, (x) =>
        settings.update({ brightness: x }),
      ),
      slider(t("settings.volume"), 0, 1, 0.01, v.volume, (x) => settings.update({ volume: x })),
      checkbox(t("settings.invertY"), v.invertY, (x) => settings.update({ invertY: x })),
    );

    panel.append(title, resume, this.status, form);
    this.root.append(panel);
    parent.append(this.root);
  }

  show(): void {
    this.status.textContent = t("pause.resumeHint");
    this.status.classList.remove("error");
    this.root.classList.remove("hidden");
    this.root.querySelector<HTMLButtonElement>("button.primary")?.focus();
  }

  hide(): void {
    this.root.classList.add("hidden");
  }

  showLockFailed(): void {
    this.status.textContent = t("pause.lockFailed");
    this.status.classList.add("error");
  }
}

function slider(
  label: string,
  min: number,
  max: number,
  step: number,
  value: number,
  onInput: (v: number) => void,
): HTMLElement {
  const row = el("label", "setting");
  const name = el("span", undefined, label);
  const input = el("input");
  input.type = "range";
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  const out = el("output", undefined, value.toFixed(2));
  input.addEventListener("input", () => {
    const x = Number(input.value);
    out.textContent = x.toFixed(2);
    onInput(x);
  });
  row.append(name, input, out);
  return row;
}

function checkbox(label: string, value: boolean, onChange: (v: boolean) => void): HTMLElement {
  const row = el("label", "setting setting-check");
  const input = el("input");
  input.type = "checkbox";
  input.checked = value;
  input.addEventListener("change", () => onChange(input.checked));
  row.append(input, el("span", undefined, label));
  return row;
}

/** Fatal error (e.g. no WebGL 2). */
export function showFatal(parent: HTMLElement, text: string): void {
  const o = el("div", "overlay fatal");
  o.append(el("h1", "title", t("title")), el("p", undefined, text));
  parent.append(o);
}
