/**
 * Key bindings use KeyboardEvent.code (physical key position), so they work on
 * AZERTY/QWERTZ layouts too.
 *
 * Design note: Crouch is bound to C, not Ctrl. In a browser, Ctrl+W closes the
 * tab and pointer lock cannot block it, so Ctrl+W (crouch-walk) would quit the game.
 *
 * Pause is not a key binding: the browser always uses Esc to release pointer
 * lock, so the game pauses on the `pointerlockchange` event instead.
 */
export type Action =
  | "forward"
  | "backward"
  | "left"
  | "right"
  | "sprint"
  | "crouch"
  | "interact"
  | "flashlight";

export const DEFAULT_BINDINGS: Readonly<Record<Action, readonly string[]>> = {
  forward: ["KeyW", "ArrowUp"],
  backward: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  sprint: ["ShiftLeft", "ShiftRight"],
  crouch: ["KeyC"],
  interact: ["KeyE"],
  flashlight: ["KeyF"],
};

/** Codes that must never be bound because the browser reserves them. */
export const RESERVED_CODES: readonly string[] = [
  "Escape",
  "ControlLeft",
  "ControlRight",
  "MetaLeft",
  "MetaRight",
];

export function actionForCode(
  code: string,
  bindings: Readonly<Record<Action, readonly string[]>> = DEFAULT_BINDINGS,
): Action | undefined {
  for (const action of Object.keys(bindings) as Action[]) {
    if (bindings[action].includes(code)) return action;
  }
  return undefined;
}
