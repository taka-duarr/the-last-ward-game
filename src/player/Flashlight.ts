import type { Camera } from "@babylonjs/core/Cameras/camera";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import { FLASHLIGHT } from "../config/tuning";
import { BatteryModel } from "./BatteryModel";

/**
 * Camera-mounted spotlight with a limited battery.
 * The beam lags slightly behind the view (sway) and flickers when the battery is low.
 * It is the only shadow-casting light, which keeps the shadow cost to a single map.
 */
export class Flashlight {
  readonly battery = new BatteryModel();
  readonly light: SpotLight;
  readonly shadows: ShadowGenerator;
  private flickerTimer = 0;
  private flickerFactor = 1;
  private intensity = 0;

  constructor(scene: Scene, camera: Camera) {
    this.light = new SpotLight(
      "flashlight",
      new Vector3(0.18, -0.15, 0.1),
      new Vector3(-0.02, 0.02, 1),
      FLASHLIGHT.angle,
      FLASHLIGHT.exponent,
      scene,
    );
    this.light.parent = camera;
    this.light.diffuse = new Color3(1, 0.93, 0.8);
    this.light.specular = new Color3(0.5, 0.47, 0.4);
    this.light.range = FLASHLIGHT.range;
    this.light.intensity = 0;

    this.shadows = new ShadowGenerator(1024, this.light);
    this.shadows.usePercentageCloserFiltering = true;
    this.shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
    this.shadows.bias = 0.0008;
    this.shadows.normalBias = 0.02;
    this.light.shadowMinZ = 0.1;
    this.light.shadowMaxZ = FLASHLIGHT.range;
  }

  toggle(): boolean {
    return this.battery.toggle();
  }

  update(dt: number): void {
    this.battery.update(dt);

    if (this.battery.isLow && this.battery.isOn) {
      this.flickerTimer -= dt;
      if (this.flickerTimer <= 0) {
        // Mostly steady, with brief random dips. Lower charge = more frequent dips.
        const severity = 1 - this.battery.ratio / 0.2;
        const dip = Math.random() < 0.25 + severity * 0.5;
        this.flickerFactor = dip ? 0.1 + Math.random() * 0.5 : 1;
        this.flickerTimer = dip ? 0.04 + Math.random() * 0.08 : 0.2 + Math.random() * 0.8;
      }
    } else {
      this.flickerFactor = 1;
    }

    const lowDim = this.battery.isLow ? 0.55 + 0.45 * (this.battery.ratio / 0.2) : 1;
    const target = this.battery.isOn ? FLASHLIGHT.intensity * lowDim * this.flickerFactor : 0;
    // Short ramp so switching on/off feels physical rather than instant.
    this.intensity += (target - this.intensity) * Math.min(1, dt * 30);
    this.light.intensity = this.intensity;
    this.light.setEnabled(this.intensity > 0.01);
  }
}
