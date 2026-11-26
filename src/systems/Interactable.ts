import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";

/** Anything the player can look at and press E on. */
export interface Interactable {
  /** Prompt text shown while the object is targeted (already localized). */
  prompt(): string;
  interact(): void;
}

interface InteractableMetadata {
  interactable?: Interactable;
}

export function makeInteractable(mesh: AbstractMesh, target: Interactable): void {
  mesh.metadata = { ...(mesh.metadata ?? {}), interactable: target } satisfies InteractableMetadata;
  mesh.isPickable = true;
}

export function getInteractable(mesh: AbstractMesh | null | undefined): Interactable | undefined {
  let m: AbstractMesh | null | undefined = mesh;
  // Walk up the hierarchy so child meshes (e.g. a door handle) count as the parent object.
  while (m) {
    const meta = m.metadata as InteractableMetadata | null;
    if (meta?.interactable) return meta.interactable;
    m = m.parent as AbstractMesh | null;
  }
  return undefined;
}
