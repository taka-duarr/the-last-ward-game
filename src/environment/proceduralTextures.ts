import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { Scene } from "@babylonjs/core/scene";

/**
 * Placeholder textures painted on a 2D canvas at load time.
 * They avoid any third-party asset licensing for the prototype and keep the
 * download tiny. They will be replaced by authored KTX2 textures later.
 */

/** Deterministic PRNG so textures look identical every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Painter = (ctx: CanvasRenderingContext2D, size: number, rand: () => number) => void;

/**
 * Paint on an offscreen canvas and upload it as a regular Texture (data URL).
 * A plain Texture can be cloned cheaply for different tiling: clones share the
 * GPU texture. (Cloning a DynamicTexture does not, and the clones never become ready.)
 */
function make(scene: Scene, name: string, size: number, seed: number, paint: Painter): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  paint(ctx, size, mulberry32(seed));
  const tex = new Texture(canvas.toDataURL("image/png"), scene, false, true);
  tex.name = name;
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 4;
  return tex;
}

function speckle(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  color: string,
  maxR: number,
  alpha: number,
): void {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = rand() * alpha;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, rand() * maxR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Soft blotches (water damage, mould). */
function stains(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  rgb: string,
  maxAlpha: number,
): void {
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = size * (0.05 + rand() * 0.25);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${rand() * maxAlpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/** Drips running down from the top edge. */
function drips(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const len = size * (0.1 + rand() * 0.5);
    const g = ctx.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, "rgba(40,32,20,0.35)");
    g.addColorStop(1, "rgba(40,32,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 1 + rand() * 3, len);
  }
}

/** Two-tone institutional wall: dirty green upper, darker grey-green wainscot below. */
export function wallTexture(scene: Scene): Texture {
  return make(scene, "tex-wall", 512, 11, (ctx, s, rand) => {
    ctx.fillStyle = "#5d6b5c";
    ctx.fillRect(0, 0, s, s);
    // Wainscot: the lower ~35% of a 3 m wall is ~1.05 m.
    const band = s * 0.65;
    ctx.fillStyle = "#3b433d";
    ctx.fillRect(0, band, s, s - band);
    ctx.fillStyle = "#2a2f2b";
    ctx.fillRect(0, band - 4, s, 6);
    speckle(ctx, s, rand, 3500, "#1e221f", 1.6, 0.35);
    speckle(ctx, s, rand, 900, "#8a947f", 1.2, 0.25);
    stains(ctx, s, rand, 14, "52,46,30", 0.4);
    stains(ctx, s, rand, 6, "30,40,28", 0.35);
    drips(ctx, s, rand, 40);
    // Peeling paint flakes.
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(150,150,130,${0.15 + rand() * 0.25})`;
      const x = rand() * s;
      const y = rand() * band;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) ctx.lineTo(x + (rand() - 0.5) * 30, y + (rand() - 0.5) * 22);
      ctx.closePath();
      ctx.fill();
    }
    // A few cracks.
    ctx.strokeStyle = "rgba(15,15,12,0.55)";
    for (let i = 0; i < 5; i++) {
      ctx.lineWidth = 0.6 + rand();
      let x = rand() * s;
      let y = rand() * s * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 12; k++) {
        x += (rand() - 0.5) * 22;
        y += rand() * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Worn checker floor tiles. One texture repeat = 4x4 tiles. */
export function floorTexture(scene: Scene): Texture {
  return make(scene, "tex-floor", 512, 23, (ctx, s, rand) => {
    const n = 4;
    const t = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const light = (x + y) % 2 === 0;
        const v = light ? 120 + rand() * 20 : 52 + rand() * 12;
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        ctx.fillRect(x * t, y * t, t, t);
      }
    }
    ctx.strokeStyle = "rgba(20,18,15,0.8)";
    ctx.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * t, 0);
      ctx.lineTo(i * t, s);
      ctx.moveTo(0, i * t);
      ctx.lineTo(s, i * t);
      ctx.stroke();
    }
    stains(ctx, s, rand, 18, "35,28,18", 0.55);
    stains(ctx, s, rand, 3, "60,18,14", 0.25); // restrained dark-red accent
    speckle(ctx, s, rand, 5000, "#16140f", 1.4, 0.5);
  });
}

export function ceilingTexture(scene: Scene): Texture {
  return make(scene, "tex-ceiling", 256, 37, (ctx, s, rand) => {
    ctx.fillStyle = "#6d6a60";
    ctx.fillRect(0, 0, s, s);
    // Acoustic ceiling tile grid (2x2 per repeat).
    ctx.strokeStyle = "rgba(30,28,24,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, s / 2, s / 2);
    ctx.strokeRect(s / 2, 0, s / 2, s / 2);
    ctx.strokeRect(0, s / 2, s / 2, s / 2);
    ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
    speckle(ctx, s, rand, 2500, "#2d2a24", 1, 0.5);
    stains(ctx, s, rand, 8, "70,55,30", 0.6);
  });
}

export function metalDoorTexture(scene: Scene): Texture {
  return make(scene, "tex-door", 256, 41, (ctx, s, rand) => {
    ctx.fillStyle = "#4b5249";
    ctx.fillRect(0, 0, s, s);
    // Recessed panels.
    ctx.strokeStyle = "rgba(20,22,20,0.7)";
    ctx.lineWidth = 4;
    ctx.strokeRect(s * 0.15, s * 0.1, s * 0.7, s * 0.35);
    ctx.strokeRect(s * 0.15, s * 0.55, s * 0.7, s * 0.35);
    stains(ctx, s, rand, 10, "90,50,25", 0.5); // rust
    speckle(ctx, s, rand, 1800, "#1a1c1a", 1.2, 0.5);
    // Scratches near the handle.
    ctx.strokeStyle = "rgba(160,160,150,0.25)";
    for (let i = 0; i < 30; i++) {
      ctx.lineWidth = 0.5;
      const x = s * (0.6 + rand() * 0.3);
      const y = s * (0.4 + rand() * 0.2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 30, y + (rand() - 0.5) * 30);
      ctx.stroke();
    }
  });
}

export function fabricTexture(scene: Scene): Texture {
  return make(scene, "tex-fabric", 256, 53, (ctx, s, rand) => {
    ctx.fillStyle = "#8b877a";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(60,58,50,0.25)";
    for (let i = 0; i < s; i += 3) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }
    stains(ctx, s, rand, 9, "80,62,35", 0.55);
    stains(ctx, s, rand, 2, "70,20,15", 0.3);
  });
}

export function woodTexture(scene: Scene): Texture {
  return make(scene, "tex-wood", 256, 67, (ctx, s, rand) => {
    ctx.fillStyle = "#4a3b2b";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = `rgba(${30 + rand() * 30},${22 + rand() * 20},${14 + rand() * 10},0.5)`;
      ctx.lineWidth = 0.5 + rand() * 2;
      const y = rand() * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.3, y + (rand() - 0.5) * 12, s * 0.7, y + (rand() - 0.5) * 12, s, y);
      ctx.stroke();
    }
    speckle(ctx, s, rand, 800, "#1a130c", 1.2, 0.6);
  });
}
