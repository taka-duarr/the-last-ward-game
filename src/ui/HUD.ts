/**
 * Minimal DOM HUD layered over the canvas: crosshair, contextual prompt,
 * flashlight battery, stamina (only while not full), messages and objectives.
 * DOM keeps text crisp and accessible and is cheaper than a 3D GUI layer.
 */
export class HUD {
  private readonly root: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly crosshair: HTMLElement;
  private readonly batteryFill: HTMLElement;
  private readonly battery: HTMLElement;
  private readonly staminaFill: HTMLElement;
  private readonly stamina: HTMLElement;
  private readonly message: HTMLElement;
  private readonly objective: HTMLElement;
  private messageTimer = 0;
  private objectiveTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = el("div", "hud");
    this.crosshair = el("div", "hud-crosshair");
    this.prompt = el("div", "hud-prompt");
    this.message = el("div", "hud-message");
    this.message.setAttribute("role", "status");
    this.message.setAttribute("aria-live", "polite");
    this.objective = el("div", "hud-objective");
    this.objective.setAttribute("aria-live", "polite");

    this.battery = el("div", "hud-meter hud-battery");
    this.battery.append(el("span", "hud-meter-icon"));
    const bTrack = el("div", "hud-meter-track");
    this.batteryFill = el("div", "hud-meter-fill");
    bTrack.append(this.batteryFill);
    this.battery.append(bTrack);

    this.stamina = el("div", "hud-meter hud-stamina");
    const sTrack = el("div", "hud-meter-track");
    this.staminaFill = el("div", "hud-meter-fill");
    sTrack.append(this.staminaFill);
    this.stamina.append(sTrack);

    this.root.append(
      this.crosshair,
      this.prompt,
      this.message,
      this.objective,
      this.battery,
      this.stamina,
    );
    parent.append(this.root);
  }

  setVisible(v: boolean): void {
    this.root.classList.toggle("hidden", !v);
  }

  setPrompt(text: string | undefined): void {
    this.prompt.textContent = text ?? "";
    this.prompt.classList.toggle("visible", !!text);
    this.crosshair.classList.toggle("active", !!text);
  }

  setBattery(ratio: number, on: boolean, low: boolean): void {
    this.batteryFill.style.transform = `scaleX(${ratio})`;
    this.battery.classList.toggle("off", !on);
    this.battery.classList.toggle("low", low);
  }

  setStamina(ratio: number, exhausted: boolean): void {
    this.staminaFill.style.transform = `scaleX(${ratio})`;
    this.stamina.classList.toggle("visible", ratio < 0.995);
    this.stamina.classList.toggle("exhausted", exhausted);
  }

  showMessage(text: string, seconds = 2.5): void {
    this.message.textContent = text;
    this.message.classList.add("visible");
    this.messageTimer = seconds;
  }

  showObjective(text: string, seconds = 5): void {
    this.objective.textContent = text;
    this.objective.classList.add("visible");
    this.objectiveTimer = seconds;
  }

  update(dt: number): void {
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) this.message.classList.remove("visible");
    }
    if (this.objectiveTimer > 0) {
      this.objectiveTimer -= dt;
      if (this.objectiveTimer <= 0) this.objective.classList.remove("visible");
    }
  }
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}
