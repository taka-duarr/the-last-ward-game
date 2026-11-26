import { UniversalCamera } from "@babylonjs/core/Cameras/universalCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import { FOOTSTEPS, PLAYER } from "../config/tuning";
import type { InputManager } from "../core/InputManager";
import type { Settings } from "../core/Settings";
import { StaminaModel } from "./StaminaModel";

export type Gait = "walk" | "sprint" | "crouch";

/**
 * First-person player. An invisible capsule collider moves with
 * `moveWithCollisions` (Babylon built-in collisions, no physics engine needed
 * for Prototype 1). The camera follows the collider at eye height.
 * Mouse look is handled manually for precise sensitivity and pitch clamping.
 */
export class PlayerController {
  readonly camera: UniversalCamera;
  readonly stamina = new StaminaModel();
  private readonly body: Mesh;
  private yaw: number;
  private pitch = 0;
  private readonly velocity = Vector3.Zero();
  private verticalSpeed = 0;
  private eyeHeight: number = PLAYER.eyeHeightStanding;
  private strideAccumulator = 0;
  private _gait: Gait = "walk";
  private _isMoving = false;
  private headBobPhase = 0;

  /** Fired each time a footstep should sound. */
  onFootstep: (gait: Gait) => void = () => {};

  constructor(
    private readonly scene: Scene,
    private readonly input: InputManager,
    private readonly settings: Settings,
    spawn: Vector3,
    spawnYaw: number,
  ) {
    const e = PLAYER.ellipsoid;
    this.body = CreateCapsule("player-body", { radius: e.x, height: e.y * 2 }, scene);
    this.body.isVisible = false;
    this.body.isPickable = false;
    this.body.checkCollisions = false; // it is the mover, not an obstacle
    this.body.ellipsoid = new Vector3(e.x, e.y, e.z);
    this.body.position = spawn.add(new Vector3(0, e.y, 0));

    this.camera = new UniversalCamera("player-camera", Vector3.Zero(), scene);
    this.camera.inputs.clear(); // we drive the camera ourselves
    this.camera.minZ = 0.05;
    this.camera.maxZ = 80;
    this.camera.fov = 1.15;
    this.yaw = spawnYaw;
    this.syncCamera(0);
  }

  get position(): Vector3 {
    return this.body.position;
  }

  get gait(): Gait {
    return this._gait;
  }

  get isMoving(): boolean {
    return this._isMoving;
  }

  /** Horizontal distance from the player's collider centre to a point. */
  horizontalDistanceTo(p: Vector3): number {
    const dx = this.body.position.x - p.x;
    const dz = this.body.position.z - p.z;
    return Math.hypot(dx, dz);
  }

  update(dt: number): void {
    this.updateLook();
    this.updateMovement(dt);
    this.syncCamera(dt);
  }

  private updateLook(): void {
    const { dx, dy } = this.input.consumeMouseDelta();
    const sens = this.settings.values.sensitivity * 0.0022;
    const invert = this.settings.values.invertY ? -1 : 1;
    this.yaw += dx * sens;
    this.pitch += dy * sens * invert;
    this.pitch = Math.max(-PLAYER.maxPitch, Math.min(PLAYER.maxPitch, this.pitch));
  }

  private updateMovement(dt: number): void {
    const inp = this.input;
    let fx = 0;
    let fz = 0;
    if (inp.isHeld("forward")) fz += 1;
    if (inp.isHeld("backward")) fz -= 1;
    if (inp.isHeld("right")) fx += 1;
    if (inp.isHeld("left")) fx -= 1;
    const len = Math.hypot(fx, fz);
    this._isMoving = len > 0;
    if (len > 0) {
      fx /= len;
      fz /= len;
    }

    const crouching = inp.isHeld("crouch");
    const wantsSprint = inp.isHeld("sprint") && fz > 0 && !crouching && this._isMoving;
    const sprinting = wantsSprint && this.stamina.canSprint();
    this.stamina.update(dt, sprinting);
    this._gait = crouching ? "crouch" : sprinting ? "sprint" : "walk";

    const speed =
      this._gait === "sprint"
        ? PLAYER.sprintSpeed
        : this._gait === "crouch"
          ? PLAYER.crouchSpeed
          : PLAYER.walkSpeed;

    // Camera-relative direction on the horizontal plane.
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const targetX = (fz * sin + fx * cos) * speed;
    const targetZ = (fz * cos - fx * sin) * speed;
    const k = Math.min(1, PLAYER.acceleration * dt);
    this.velocity.x += (targetX - this.velocity.x) * k;
    this.velocity.z += (targetZ - this.velocity.z) * k;

    this.verticalSpeed -= PLAYER.gravity * dt;
    const displacement = new Vector3(
      this.velocity.x * dt,
      this.verticalSpeed * dt,
      this.velocity.z * dt,
    );
    const beforeY = this.body.position.y;
    const before = this.body.position.clone();
    this.body.moveWithCollisions(displacement);
    // Grounded: we tried to fall but were stopped.
    if (this.body.position.y > beforeY + displacement.y + 1e-4) this.verticalSpeed = 0;

    // Footsteps are driven by actual distance travelled, so walking into a wall is silent.
    const moved = Math.hypot(this.body.position.x - before.x, this.body.position.z - before.z);
    const stride =
      this._gait === "sprint"
        ? FOOTSTEPS.strideSprint
        : this._gait === "crouch"
          ? FOOTSTEPS.strideCrouch
          : FOOTSTEPS.strideWalk;
    this.strideAccumulator += moved;
    if (this.strideAccumulator >= stride) {
      this.strideAccumulator = 0;
      this.onFootstep(this._gait);
    }
    this.headBobPhase += (moved / stride) * Math.PI;

    const targetEye = crouching ? PLAYER.eyeHeightCrouching : PLAYER.eyeHeightStanding;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, PLAYER.crouchTransitionSpeed * dt);
  }

  private syncCamera(_dt: number): void {
    const feetY = this.body.position.y - PLAYER.ellipsoid.y;
    const bobAmount = this._isMoving ? (this._gait === "sprint" ? 0.045 : 0.025) : 0;
    const bob = Math.sin(this.headBobPhase) * bobAmount;
    this.camera.position.set(
      this.body.position.x,
      feetY + this.eyeHeight + bob,
      this.body.position.z,
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  dispose(): void {
    this.body.dispose();
    this.camera.dispose();
    void this.scene;
  }
}
