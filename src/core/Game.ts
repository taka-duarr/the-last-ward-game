import { Engine } from "@babylonjs/core/Engines/engine";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { Scene } from "@babylonjs/core/scene";
// Side-effect imports required by the modular build (tree-shaken otherwise).
import "@babylonjs/core/Collisions/collisionCoordinator";
import "@babylonjs/core/Culling/ray";
import { INTERACTION } from "../config/tuning";
import { HospitalLevel, SPAWN } from "../environment/HospitalLevel";
import { t } from "../i18n";
import { Flashlight } from "../player/Flashlight";
import { PlayerController } from "../player/PlayerController";
import { AudioSystem } from "../systems/AudioSystem";
import { getInteractable, type Interactable } from "../systems/Interactable";
import { HUD } from "../ui/HUD";
import { PauseMenu, StartScreen } from "../ui/Menus";
import { InputManager } from "./InputManager";
import { Settings } from "./Settings";

export type GameState = "title" | "playing" | "paused";

/**
 * Composition root: owns the engine, scene and all systems, and runs the frame loop.
 */
export class Game {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly settings = new Settings();
  readonly input: InputManager;
  readonly audio = new AudioSystem();
  readonly player: PlayerController;
  readonly flashlight: Flashlight;
  readonly level: HospitalLevel;
  readonly hud: HUD;
  private readonly pipeline: DefaultRenderingPipeline;
  private readonly startScreen: StartScreen;
  private readonly pauseMenu: PauseMenu;
  private state: GameState = "title";
  private target?: Interactable;
  private elapsed = 0;
  private reachedCorridor = false;
  private flashlightHintShown = false;
  private fpsEl?: HTMLElement;
  private fpsTimer = 0;

  /** Throws if WebGL 2 is unavailable; the caller shows a fatal message. */
  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.engine = new Engine(canvas, true, {
      stencil: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
      disableWebGL2Support: false,
      audioEngine: false, // we use our own Web Audio graph
    });
    if (this.engine.webGLVersion < 2) {
      this.engine.dispose();
      throw new Error("WebGL2 unavailable");
    }
    // Cap the render resolution on very high-DPI screens to protect frame rate.
    this.engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio / 1.5));

    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0, 0, 0, 1);
    this.scene.ambientColor = new Color3(0, 0, 0);
    this.scene.collisionsEnabled = true;
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.09;
    this.scene.fogColor = new Color3(0.01, 0.012, 0.012);
    this.scene.skipPointerMovePicking = true; // we pick from the screen centre ourselves

    this.input = new InputManager(canvas);

    // Player and flashlight first: the level registers shadow casters on the flashlight.
    this.player = new PlayerController(
      this.scene,
      this.input,
      this.settings,
      SPAWN.position.clone(),
      SPAWN.yaw,
    );
    this.flashlight = new Flashlight(this.scene, this.player.camera);
    this.level = new HospitalLevel(this.scene, this.flashlight.shadows, {
      getPlayerPosition: () => this.player.position,
      onSound: (kind, at) => this.audio.playDoor(kind, at),
      onMessage: (text) => this.hud.showMessage(text),
      onSwitchFlipped: (at) => this.audio.playSwitch(at),
    });
    this.player.onFootstep = (gait) => this.audio.playFootstep(gait);
    this.scene.activeCamera = this.player.camera;

    this.pipeline = this.createPipeline();

    this.hud = new HUD(uiRoot);
    this.hud.setVisible(false);
    this.startScreen = new StartScreen(uiRoot, () => void this.start());
    this.pauseMenu = new PauseMenu(uiRoot, this.settings, () => void this.resume());

    this.settings.onChange((v) => {
      this.audio.setVolume(v.volume);
      this.pipeline.imageProcessing.exposure = v.brightness;
    });
    this.audio.setVolume(this.settings.values.volume);

    this.input.onLockChange((locked) => {
      if (!locked && this.state === "playing") this.pause();
    });

    if (import.meta.env.DEV) {
      this.fpsEl = document.createElement("div");
      this.fpsEl.className = "dev-fps";
      uiRoot.append(this.fpsEl);
    }

    window.addEventListener("resize", () => this.engine.resize());
    this.engine.runRenderLoop(() => this.frame());
  }

  get currentState(): GameState {
    return this.state;
  }

  private createPipeline(): DefaultRenderingPipeline {
    const p = new DefaultRenderingPipeline("post", true, this.scene, [this.player.camera]);
    p.samples = 4;
    p.fxaaEnabled = false;
    p.imageProcessingEnabled = true;
    const ip = p.imageProcessing;
    ip.toneMappingEnabled = true;
    ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    ip.contrast = 1.35;
    ip.exposure = this.settings.values.brightness;
    ip.vignetteEnabled = true;
    ip.vignetteWeight = 2.2;
    ip.vignetteStretch = 0.3;
    ip.vignetteColor = new Color4(0, 0, 0, 0);
    p.grainEnabled = true;
    p.grain.intensity = 9;
    p.grain.animated = true;
    p.chromaticAberrationEnabled = true;
    p.chromaticAberration.aberrationAmount = 14;
    p.chromaticAberration.radialIntensity = 0.8;
    return p;
  }

  /** Called from the title screen click (a user gesture). */
  private async start(): Promise<void> {
    if (this.state !== "title") return;
    this.startScreen.setLoading(true);
    // Audio must start inside the gesture; do not await anything before it.
    const audioReady = this.audio.start(this.level.humSources);
    const locked = await this.input.requestLock();
    await audioReady.catch(() => undefined);
    this.startScreen.hide();
    this.hud.setVisible(true);
    this.state = "playing";
    if (!locked) this.pause(true);
    this.hud.showObjective(t("objective.wake"));
  }

  /** Dev/test only: enter play without pointer lock. */
  debugPlay(): void {
    if (!import.meta.env.DEV) return;
    this.input.debugBypassLock = true;
    this.startScreen.hide();
    this.pauseMenu.hide();
    this.hud.setVisible(true);
    this.audio.setPaused(false);
    this.state = "playing";
  }

  private pause(lockFailed = false): void {
    this.state = "paused";
    this.audio.setPaused(true);
    this.hud.setVisible(false);
    this.pauseMenu.show();
    if (lockFailed) this.pauseMenu.showLockFailed();
  }

  private async resume(): Promise<void> {
    if (this.state !== "paused") return;
    const ok = await this.input.requestLock();
    if (!ok) {
      this.pauseMenu.showLockFailed();
      return;
    }
    this.pauseMenu.hide();
    this.hud.setVisible(true);
    this.audio.setPaused(false);
    this.state = "playing";
  }

  private frame(): void {
    // Clamp dt so a stalled tab does not teleport the player through walls.
    const dt = Math.min(this.engine.getDeltaTime() / 1000, 1 / 20);

    if (this.state === "playing") {
      this.update(dt);
    }
    this.level.update(dt);
    for (const d of this.level.doors) d.update(dt);
    this.flashlight.update(this.state === "playing" ? dt : 0);
    this.hud.update(dt);
    this.input.endFrame();
    this.scene.render();

    if (this.fpsEl) {
      this.fpsTimer -= dt;
      if (this.fpsTimer <= 0) {
        this.fpsTimer = 0.5;
        this.fpsEl.textContent = `${this.engine.getFps().toFixed(0)} fps`;
      }
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;
    this.player.update(dt);

    if (this.input.wasPressed("flashlight")) {
      this.audio.playFlashlightClick();
      const on = this.flashlight.toggle();
      if (!on && this.flashlight.battery.isEmpty) this.hud.showMessage(t("msg.flashlightEmpty"));
    }

    this.updateInteraction();

    if (!this.flashlightHintShown && this.elapsed > 6 && !this.flashlight.battery.isOn) {
      this.flashlightHintShown = true;
      this.hud.showMessage(t("hud.flashlightHint"), 4);
    }
    if (!this.reachedCorridor && this.level.isInCorridor(this.player.position)) {
      this.reachedCorridor = true;
      this.hud.showObjective(t("objective.corridor"));
    }

    const cam = this.player.camera;
    this.audio.updateListener(
      cam.globalPosition,
      cam.getDirection(Vector3.Forward()),
      cam.upVector,
      dt,
    );

    const b = this.flashlight.battery;
    this.hud.setBattery(b.ratio, b.isOn, b.isLow);
    this.hud.setStamina(this.player.stamina.ratio, this.player.stamina.isExhausted);
  }

  private updateInteraction(): void {
    const cam = this.player.camera;
    const ray = cam.getForwardRay(INTERACTION.range);
    const hit = this.scene.pickWithRay(ray);
    this.target = hit?.hit ? getInteractable(hit.pickedMesh) : undefined;
    this.hud.setPrompt(this.target?.prompt());
    if (this.target && this.input.wasPressed("interact")) {
      this.target.interact();
    }
  }
}
