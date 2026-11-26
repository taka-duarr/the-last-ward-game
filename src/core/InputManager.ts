import { type Action, actionForCode } from "../config/controls";

type Listener = () => void;

/**
 * Keyboard + mouse state and pointer-lock lifecycle.
 *
 * Pause is driven by `pointerlockchange`, not by an Esc keydown: the browser
 * releases pointer lock on Esc itself and does not always deliver the key event.
 */
export class InputManager {
  private readonly held = new Set<Action>();
  private readonly pressedThisFrame = new Set<Action>();
  private mouseDX = 0;
  private mouseDY = 0;
  private readonly lockListeners: Array<(locked: boolean) => void> = [];
  private readonly disposers: Listener[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {
    const onKeyDown = (e: KeyboardEvent) => {
      const action = actionForCode(e.code);
      if (!action || !this.isLocked) return;
      e.preventDefault();
      if (!e.repeat) this.pressedThisFrame.add(action);
      this.held.add(action);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const action = actionForCode(e.code);
      if (action) this.held.delete(action);
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!this.isLocked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    };
    const onLockChange = () => {
      const locked = this.isLocked;
      if (!locked) this.releaseAll();
      for (const l of this.lockListeners) l(locked);
    };
    // Losing focus (alt-tab) must not leave keys "stuck" down.
    const onBlur = () => this.releaseAll();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("pointerlockchange", onLockChange);
    window.addEventListener("blur", onBlur);
    this.disposers.push(
      () => window.removeEventListener("keydown", onKeyDown),
      () => window.removeEventListener("keyup", onKeyUp),
      () => document.removeEventListener("mousemove", onMouseMove),
      () => document.removeEventListener("pointerlockchange", onLockChange),
      () => window.removeEventListener("blur", onBlur),
    );
  }

  /**
   * Dev/test only: treat input as captured without real pointer lock
   * (automated browsers and embedded previews refuse pointer lock).
   */
  debugBypassLock = false;

  get isLocked(): boolean {
    return this.debugBypassLock || document.pointerLockElement === this.canvas;
  }

  /**
   * Must be called from a user gesture (click). Chrome refuses a re-lock for
   * ~1s after the user pressed Esc, so the promise may reject; callers show a retry hint.
   */
  async requestLock(): Promise<boolean> {
    try {
      // `unadjustedMovement` gives raw mouse input where supported; fall back if not.
      await this.canvas.requestPointerLock({ unadjustedMovement: true });
      return true;
    } catch {
      try {
        await this.canvas.requestPointerLock();
        return true;
      } catch {
        return false;
      }
    }
  }

  onLockChange(listener: (locked: boolean) => void): void {
    this.lockListeners.push(listener);
  }

  isHeld(action: Action): boolean {
    return this.held.has(action);
  }

  /** True only on the frame the key went down. */
  wasPressed(action: Action): boolean {
    return this.pressedThisFrame.has(action);
  }

  /** Returns accumulated mouse movement since the last call and resets it. */
  consumeMouseDelta(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Call at the end of every frame. */
  endFrame(): void {
    this.pressedThisFrame.clear();
  }

  private releaseAll(): void {
    this.held.clear();
    this.pressedThisFrame.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  dispose(): void {
    for (const d of this.disposers) d();
  }
}
