import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Gait } from "../player/PlayerController";

/**
 * Procedural audio on the raw Web Audio API.
 *
 * Every sound is synthesized at runtime, so the prototype needs no audio files
 * and has no licensing to track. Authored recordings can replace individual
 * generators later behind the same methods (playDoor, playFootstep, ...).
 *
 * The AudioContext is created in `start()`, which must be called from a user
 * gesture, because browsers block audio until the user interacts with the page.
 */
export class AudioSystem {
  private ctx?: AudioContext;
  private master?: GainNode;
  private sfxBus?: GainNode;
  private whiteNoise?: AudioBuffer;
  private nextDistantEvent = 6;
  private volume = 0.8;

  get started(): boolean {
    return this.ctx !== undefined;
  }

  /** Create and resume the audio graph. Safe to call more than once. */
  async start(humSources: Vector3[]): Promise<void> {
    if (this.ctx) {
      await this.ctx.resume();
      return;
    }
    const ctx = new AudioContext({ latencyHint: "interactive" });
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.whiteNoise = this.makeNoise("white", 2);

    this.startRoomTone();
    this.startDrone();
    for (const p of humSources) this.startHum(p);
    await ctx.resume();
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  /** Muffle everything while paused. */
  setPaused(paused: boolean): void {
    if (!this.ctx || !this.master) return;
    const target = paused ? this.volume * 0.15 : this.volume;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  /** Keep the listener on the camera. */
  updateListener(pos: Vector3, forward: Vector3, up: Vector3, dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const l = ctx.listener;
    if (l.positionX) {
      const t = ctx.currentTime;
      l.positionX.setValueAtTime(pos.x, t);
      l.positionY.setValueAtTime(pos.y, t);
      l.positionZ.setValueAtTime(pos.z, t);
      l.forwardX.setValueAtTime(forward.x, t);
      l.forwardY.setValueAtTime(forward.y, t);
      l.forwardZ.setValueAtTime(forward.z, t);
      l.upX.setValueAtTime(up.x, t);
      l.upY.setValueAtTime(up.y, t);
      l.upZ.setValueAtTime(up.z, t);
    } else {
      // Older Safari: deprecated setters.
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }

    // Occasional distant building sounds around the listener.
    this.nextDistantEvent -= dt;
    if (this.nextDistantEvent <= 0) {
      this.nextDistantEvent = 8 + Math.random() * 14;
      const angle = Math.random() * Math.PI * 2;
      const dist = 7 + Math.random() * 8;
      const p = {
        x: pos.x + Math.cos(angle) * dist,
        y: pos.y + (Math.random() - 0.3) * 3,
        z: pos.z + Math.sin(angle) * dist,
      };
      if (Math.random() < 0.55) this.playMetalImpact(p);
      else this.playCreak(p, 0.35, 1.6 + Math.random());
    }
  }

  // ------------------------------------------------------------ one-shots

  playFootstep(gait: Gait): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || !this.whiteNoise) return;
    const t = ctx.currentTime;
    const gain = gait === "sprint" ? 0.42 : gait === "crouch" ? 0.08 : 0.2;
    const src = ctx.createBufferSource();
    src.buffer = this.whiteNoise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = (gait === "sprint" ? 900 : 600) + Math.random() * 300;
    const bp = ctx.createBiquadFilter();
    bp.type = "peaking";
    bp.frequency.value = 120;
    bp.gain.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + (gait === "sprint" ? 0.14 : 0.2));
    src.connect(lp).connect(bp).connect(g).connect(this.sfxBus);
    src.start(t, Math.random() * 1.5, 0.25);
  }

  playDoor(kind: "open" | "close" | "locked", at: Vector3): void {
    if (kind === "open") {
      this.playCreak(at, 0.5, 0.9);
    } else if (kind === "close") {
      this.playCreak(at, 0.25, 0.45);
      this.playThud(at, 0.45, 0.6);
    } else {
      // Handle rattle: a few quick metallic knocks.
      for (let i = 0; i < 3; i++) this.playClick(at, 0.35, i * 0.09 + Math.random() * 0.02, 1400);
    }
  }

  playSwitch(at: Vector3): void {
    this.playClick(at, 0.4, 0, 2500);
    this.playClick(at, 0.25, 0.06, 1800);
  }

  playFlashlightClick(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;
    this.clickInto(this.sfxBus, 0.25, 0, 3200);
  }

  // ------------------------------------------------------------ generators

  private makeNoise(kind: "white" | "brown", seconds: number): AudioBuffer {
    const ctx = this.ctx as AudioContext;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") {
        d[i] = w;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
    return buf;
  }

  /**
   * Positional output. One-shots pass `lifetime` so the panner is disconnected
   * after the sound ends and does not accumulate in the graph.
   */
  private panner(
    at: { x: number; y: number; z: number },
    refDistance = 1.5,
    lifetime?: number,
  ): PannerNode {
    const ctx = this.ctx as AudioContext;
    const p = ctx.createPanner();
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = refDistance;
    p.rolloffFactor = 1.2;
    p.maxDistance = 40;
    if (p.positionX) {
      p.positionX.value = at.x;
      p.positionY.value = at.y;
      p.positionZ.value = at.z;
    } else {
      p.setPosition(at.x, at.y, at.z);
    }
    p.connect(this.sfxBus as GainNode);
    if (lifetime !== undefined) setTimeout(() => p.disconnect(), (lifetime + 0.5) * 1000);
    return p;
  }

  /** Low continuous room tone (air handling / building rumble). */
  private startRoomTone(): void {
    const ctx = this.ctx as AudioContext;
    const src = ctx.createBufferSource();
    src.buffer = this.makeNoise("brown", 6);
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.value = 0.22;
    // Slow "breathing" swell.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(g.gain);
    src
      .connect(lp)
      .connect(g)
      .connect(this.master as GainNode);
    src.start();
    lfo.start();
  }

  /** Two detuned sub tones that beat against each other: subliminal unease. */
  private startDrone(): void {
    const ctx = this.ctx as AudioContext;
    const g = ctx.createGain();
    g.gain.value = 0.045;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 220;
    lp.connect(g).connect(this.master as GainNode);
    for (const f of [55, 57.3, 82.4]) {
      const o = ctx.createOscillator();
      o.type = f > 80 ? "sine" : "triangle";
      o.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = f > 80 ? 0.35 : 1;
      o.connect(og).connect(lp);
      o.start();
    }
  }

  /** Mains hum + buzz at a fluorescent fixture. */
  private startHum(at: Vector3): void {
    const ctx = this.ctx as AudioContext;
    const p = this.panner(at, 0.8);
    const g = ctx.createGain();
    g.gain.value = 0.05;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 240;
    bp.Q.value = 2;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = 100;
    o.connect(bp).connect(g).connect(p);
    o.start();
  }

  private playCreak(at: { x: number; y: number; z: number }, gain: number, duration: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const p = this.panner(at, 1.5, duration);
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    const base = 70 + Math.random() * 60;
    o.frequency.setValueAtTime(base, t);
    // Stick-slip wobble gives the "hinge" character.
    const steps = Math.floor(duration * 14);
    for (let i = 1; i <= steps; i++) {
      o.frequency.linearRampToValueAtTime(
        base * (0.8 + Math.random() * 0.9),
        t + (i / steps) * duration,
      );
    }
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 900 + Math.random() * 600;
    bp.Q.value = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.08);
    g.gain.setValueAtTime(gain, t + duration * 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(bp).connect(g).connect(p);
    o.start(t);
    o.stop(t + duration + 0.05);
  }

  private playThud(at: { x: number; y: number; z: number }, gain: number, delay: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.whiteNoise) return;
    const t = ctx.currentTime + delay;
    const p = this.panner(at, 1.5, delay + 0.4);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(p);
    o.start(t);
    o.stop(t + 0.4);
    this.playClick(at, 0.3, delay + 0.02, 1100);
  }

  private playClick(
    at: { x: number; y: number; z: number },
    gain: number,
    delay: number,
    freq: number,
  ): void {
    if (!this.ctx) return;
    this.clickInto(this.panner(at, 1.5, delay + 0.1), gain, delay, freq);
  }

  private clickInto(dest: AudioNode, gain: number, delay: number, freq: number): void {
    const ctx = this.ctx as AudioContext;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.whiteNoise as AudioBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    src.connect(bp).connect(g).connect(dest);
    src.start(t, Math.random(), 0.05);
  }

  /** Distant pipe knock / dropped metal with a resonant ring. */
  private playMetalImpact(at: { x: number; y: number; z: number }): void {
    const ctx = this.ctx as AudioContext;
    const t = ctx.currentTime;
    const p = this.panner(at, 2, 2);
    const src = ctx.createBufferSource();
    src.buffer = this.whiteNoise as AudioBuffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1800;
    src.connect(lp);
    for (const f of [
      180 + Math.random() * 120,
      430 + Math.random() * 200,
      1010 + Math.random() * 300,
    ]) {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f;
      bp.Q.value = 30;
      lp.connect(bp).connect(g);
    }
    g.connect(p);
    src.start(t, Math.random(), 0.08);
  }
}
