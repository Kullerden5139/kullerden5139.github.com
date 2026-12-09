import type { FloorId } from './types';

export type SoundEffectKind = 'click' | 'fail' | 'pipe' | 'gear' | 'digit' | 'cassette';
export type AudioEnvironment = 'outside' | 'hospital' | 'basement' | 'inner';

/**
 * Spatial, multi-layered procedural Web Audio engine with:
 * - Warm mastering chain (high-shelf tamer + low-end warmth + bus compressor)
 * - Stereo Hospital Corridor Convolution Reverb (early wall reflections + air-damped tail)
 * - Dynamic environment beds (nocturnal garden wind, hospital HVAC/drone, sub-silo basement, Oda 5139)
 * - Multi-layer footsteps (linoleum corridor vs outdoor gravel) & approaching Stalker footsteps
 * - Machinarium-inspired mechanical foley (copper pipes, brass gears, steel keypads, deadbolts)
 */
export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private convolver: ConvolverNode | null = null;

  private pinkNoiseBuf: AudioBuffer | null = null;

  private muted = false;
  private externalSuspended = false;
  private initialized = false;
  private stepLeftNext = true;

  init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Master mastering chain: warm low-mid body + gentle top-end tamer + glue compressor
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 20;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.24;

      const lowWarmth = this.ctx.createBiquadFilter();
      lowWarmth.type = 'lowshelf';
      lowWarmth.frequency.value = 160;
      lowWarmth.gain.value = 2.5;

      const highTamer = this.ctx.createBiquadFilter();
      highTamer.type = 'highshelf';
      highTamer.frequency.value = 5400;
      highTamer.gain.value = -4.0;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted || this.externalSuspended ? 0 : 0.86;
      this.masterGain.connect(lowWarmth);
      lowWarmth.connect(highTamer);
      highTamer.connect(comp);
      comp.connect(this.ctx.destination);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 1.0;
      this.dryBus.connect(this.masterGain);

      // Stereo Hospital Corridor Convolution Reverb for realistic room reflections on steps & objects
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this.createCorridorImpulse(1.5, 3.0);

      const reverbTone = this.ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.value = 2400;

      const reverbReturn = this.ctx.createGain();
      reverbReturn.gain.value = 0.38;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 1.0;
      this.reverbSend.connect(this.convolver);
      this.convolver.connect(reverbTone);
      reverbTone.connect(reverbReturn);
      reverbReturn.connect(this.masterGain);

      // Shared 4-second Pink Noise buffer for footsteps, rustles, latches & foley
      this.pinkNoiseBuf = this.createPinkNoiseBuffer(4.0);
      this.initialized = true;
    } catch {
      // Audio unavailable
    }
  }

  private createPinkNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      ch[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buf;
  }

  private createCorridorImpulse(seconds: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    const left = buf.getChannelData(0);
    const right = buf.getChannelData(1);

    const earlyMs = [9, 17, 29, 43, 61, 84];
    let lpL = 0;
    let lpR = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, decay);
      const wL = (Math.random() * 2 - 1) * env;
      const wR = (Math.random() * 2 - 1) * env;
      lpL = lpL * 0.62 + wL * 0.38;
      lpR = lpR * 0.62 + wR * 0.38;
      left[i] = lpL * 0.52;
      right[i] = lpR * 0.52;
    }
    earlyMs.forEach((ms, idx) => {
      const sampleIdx = Math.floor((ms / 1000) * rate);
      if (sampleIdx < len) {
        const amp = 0.32 / (idx + 1);
        left[sampleIdx] += amp * (idx % 2 === 0 ? 1 : 0.65);
        right[sampleIdx] += amp * (idx % 2 === 1 ? 1 : 0.65);
      }
    });
    return buf;
  }

  private routeOutput(node: AudioNode, wetAmount = 0.25, pan = 0): void {
    if (!this.ctx || !this.dryBus || !this.reverbSend) return;
    let out: AudioNode = node;
    if (pan !== 0 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      out = panner;
    }
    out.connect(this.dryBus);
    if (wetAmount > 0.01) {
      const send = this.ctx.createGain();
      send.gain.value = wetAmount;
      out.connect(send);
      send.connect(this.reverbSend);
    }
  }

  private playPinkNoiseSlice(
    startTime: number,
    dur: number,
    vol: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q = 1.2,
    wet = 0.2,
    pan = 0,
    attack = 0.008
  ): void {
    if (!this.ctx || !this.pinkNoiseBuf || this.muted) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuf;
    const maxOffset = Math.max(0.05, this.pinkNoiseBuf.duration - dur - 0.05);
    const offset = Math.random() * maxOffset;

    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(Math.max(30, freqStart), startTime);
    flt.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + Math.max(0.015, dur));
    flt.Q.value = q;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + Math.min(attack, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);

    src.connect(flt);
    flt.connect(gain);
    this.routeOutput(gain, wet, pan);

    src.start(startTime, offset, dur + 0.02);
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
    if (!mute && !this.initialized) {
      this.init();
    }
    this.syncMasterGain();
    if (mute && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  setExternalSuspend(suspended: boolean): void {
    this.externalSuspended = suspended;
    this.syncMasterGain();
    if (suspended && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private syncMasterGain(): void {
    if (this.masterGain && this.ctx) {
      const silent = this.muted || this.externalSuspended;
      this.masterGain.gain.setTargetAtTime(silent ? 0 : 0.86, this.ctx.currentTime, 0.08);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setEnvironment(_env: AudioEnvironment): void {
    // Ambient environment bed disabled; only walking and item/object sounds play.
  }

  setFloorAtmosphere(_floor: FloorId): void {
    // Ambient drone disabled; only footstep & object/item sounds play.
  }

  updateAmbient(_elapsed: number, _danger: number, _floor: FloorId): void {
    // Ambient stingers, wind gusts, and heartbeats disabled.
  }

  updatePlayerAudio(_elapsed: number, _sprinting: boolean, _hiding: boolean, _tense: boolean): void {
    // Breathing and sprint heartbeat disabled.
  }

  playFootstep(sprinting: boolean, outside = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const pan = this.stepLeftNext ? -0.16 : 0.16;
      this.stepLeftNext = !this.stepLeftNext;
      const pitchVar = 0.91 + Math.random() * 0.18;

      if (outside) {
        // Asphalt / courtyard gravel shoe crunch
        this.playPinkNoiseSlice(
          now,
          0.07,
          sprinting ? 0.18 : 0.11,
          'bandpass',
          1150 * pitchVar,
          620,
          1.3,
          0.12,
          pan,
          0.004
        );
        this.playPinkNoiseSlice(
          now + 0.02,
          0.055,
          sprinting ? 0.11 : 0.065,
          'lowpass',
          320 * pitchVar,
          120,
          0.9,
          0.1,
          pan,
          0.005
        );
        return;
      }

      // Stage 1: Heel impact sub-thump on hospital linoleum/tile
      const heelOsc = this.ctx.createOscillator();
      const heelGain = this.ctx.createGain();
      heelOsc.type = 'sine';
      heelOsc.frequency.setValueAtTime((sprinting ? 128 : 106) * pitchVar, now);
      heelOsc.frequency.exponentialRampToValueAtTime(36, now + 0.068);
      heelGain.gain.setValueAtTime(0.001, now);
      heelGain.gain.linearRampToValueAtTime(sprinting ? 0.28 : 0.18, now + 0.005);
      heelGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.088);
      heelOsc.connect(heelGain);
      this.routeOutput(heelGain, 0.24, pan);
      heelOsc.start(now);
      heelOsc.stop(now + 0.098);

      // Low muted floor knock
      this.playPinkNoiseSlice(
        now,
        0.075,
        sprinting ? 0.23 : 0.14,
        'lowpass',
        290 * pitchVar,
        130,
        0.95,
        0.26,
        pan,
        0.004
      );

      // Stage 2: Rubber sole tap ~22ms later
      this.playPinkNoiseSlice(
        now + 0.022,
        0.06,
        sprinting ? 0.13 : 0.07,
        'bandpass',
        (sprinting ? 920 : 640) * pitchVar,
        390 * pitchVar,
        1.8,
        0.3,
        pan,
        0.005
      );

      // Stage 3: Subtle coat swish when sprinting
      if (sprinting) {
        this.playPinkNoiseSlice(now + 0.04, 0.09, 0.04, 'bandpass', 520, 380, 1.4, 0.15, pan, 0.015);
      }
    } catch {
      // ignore
    }
  }

  playWhisper(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playCreak(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.5;
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const bodyFlt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    carrier.type = 'triangle';
    carrier.frequency.setValueAtTime(118, now);
    carrier.frequency.linearRampToValueAtTime(176, now + 0.32);
    carrier.frequency.linearRampToValueAtTime(92, now + 0.78);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(28, now);
    mod.frequency.linearRampToValueAtTime(44, now + 0.35);
    mod.frequency.linearRampToValueAtTime(19, now + 0.78);
    modGain.gain.value = 65;

    bodyFlt.type = 'bandpass';
    bodyFlt.frequency.setValueAtTime(460, now);
    bodyFlt.frequency.linearRampToValueAtTime(680, now + 0.32);
    bodyFlt.frequency.linearRampToValueAtTime(340, now + 0.78);
    bodyFlt.Q.value = 3.2;

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.82);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(bodyFlt);
    bodyFlt.connect(gain);
    this.routeOutput(gain, 0.45, pan);

    mod.start(now);
    carrier.start(now);
    mod.stop(now + 0.85);
    carrier.stop(now + 0.85);
  }

  playHiddenDoorSlide(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playPinkNoiseSlice(now, 1.3, 0.36, 'lowpass', 250, 90, 1.4, 0.58, 0, 0.08);
    this.playPinkNoiseSlice(now + 0.04, 1.2, 0.16, 'bandpass', 460, 260, 2.3, 0.5, 0, 0.1);

    const rumble = this.ctx.createOscillator();
    const rGain = this.ctx.createGain();
    rumble.type = 'sine';
    rumble.frequency.setValueAtTime(58, now);
    rumble.frequency.linearRampToValueAtTime(40, now + 1.25);
    rGain.gain.setValueAtTime(0.001, now);
    rGain.gain.linearRampToValueAtTime(0.16, now + 0.15);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
    rumble.connect(rGain);
    this.routeOutput(rGain, 0.38, 0);
    rumble.start(now);
    rumble.stop(now + 1.32);

    this.playPinkNoiseSlice(now + 1.15, 0.14, 0.28, 'lowpass', 180, 62, 1.0, 0.52, 0, 0.005);
  }

  playAutoSlidingDoor(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      this.playBellPartial(880, 0.26, 0.048, now, 0.32);
      this.playPinkNoiseSlice(now + 0.04, 0.62, 0.14, 'bandpass', 480, 230, 1.4, 0.36, 0, 0.08);
      this.playPinkNoiseSlice(now + 0.56, 0.09, 0.09, 'lowpass', 190, 80, 1.0, 0.25, 0, 0.004);
    } catch {
      // ignore
    }
  }

  playKeyPickup(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Crisp 4-partial metallic key jingle
    [2850, 3960, 5120, 6240].forEach((freq, idx) => {
      this.playBellPartial(freq, 0.18, 0.026 / (idx + 1), now + idx * 0.024, 0.42);
    });
    // Warm resonant harmonic chime
    [880, 1108.73, 1318.51, 1760].forEach((freq, idx) => {
      this.playBellPartial(freq, 0.58, 0.072, now + 0.035 + idx * 0.058, 0.52);
    });
  }

  playCassetteTape(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const trigger = () => {
      if (!this.ctx || !this.masterGain || this.muted) return;
      const now = this.ctx.currentTime;
      this.playPinkNoiseSlice(now, 0.05, 0.2, 'bandpass', 1200, 600, 1.5, 0.24, 0, 0.002);
      [329.63, 392, 493.88, 587.33].forEach((f, i) => {
        this.playBellPartial(f, 0.9, 0.06, now + 0.12 + i * 0.18, 0.45);
      });
    };
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  playFlashlightClick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playPinkNoiseSlice(now, 0.018, 0.18, 'bandpass', 2600, 1450, 2.3, 0.16, -0.15, 0.001);
    const thud = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(300, now);
    thud.frequency.exponentialRampToValueAtTime(92, now + 0.028);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    thud.connect(g);
    this.routeOutput(g, 0.14, -0.15);
    thud.start(now);
    thud.stop(now + 0.036);
  }

  playLockedDoor(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.115].forEach((offset, idx) => {
      if (!this.ctx) return;
      const t = now + offset;
      this.playPinkNoiseSlice(t, 0.06, 0.2, 'bandpass', 820 - idx * 150, 300, 1.8, 0.36, 0, 0.003);
      const clunk = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      clunk.type = 'triangle';
      clunk.frequency.setValueAtTime(idx === 0 ? 155 : 128, t);
      clunk.frequency.exponentialRampToValueAtTime(54, t + 0.085);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      clunk.connect(g);
      this.routeOutput(g, 0.36, 0);
      clunk.start(t);
      clunk.stop(t + 0.105);
    });
  }

  playDoorUnlock(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Multi-pin tumbler release -> heavy bolt slide -> warm latch ring
    this.playPinkNoiseSlice(now, 0.03, 0.14, 'bandpass', 1900, 1100, 2.2, 0.28, 0, 0.002);
    this.playPinkNoiseSlice(now + 0.05, 0.04, 0.15, 'bandpass', 1500, 820, 2.0, 0.3, 0, 0.002);
    this.playBellPartial(680, 0.18, 0.075, now + 0.055, 0.34);
    this.playPinkNoiseSlice(now + 0.11, 0.08, 0.15, 'lowpass', 340, 130, 1.2, 0.34, 0, 0.004);
    this.playBellPartial(1046.5, 0.32, 0.06, now + 0.13, 0.44);
  }

  playElevatorRide(durationSec = 1.8): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const dur = Math.max(1.2, Math.min(5.0, durationSec));
    const now = this.ctx.currentTime;
    const motor = this.ctx.createOscillator();
    const motor2 = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    motor.type = 'sine';
    motor.frequency.setValueAtTime(56, now);
    motor.frequency.linearRampToValueAtTime(88, now + 0.45);
    motor.frequency.setValueAtTime(84, now + Math.max(0.5, dur - 0.45));
    motor.frequency.linearRampToValueAtTime(58, now + dur);

    motor2.type = 'triangle';
    motor2.frequency.setValueAtTime(112, now);
    motor2.frequency.linearRampToValueAtTime(176, now + 0.45);
    motor2.frequency.setValueAtTime(168, now + Math.max(0.5, dur - 0.45));
    motor2.frequency.linearRampToValueAtTime(116, now + dur);

    flt.type = 'lowpass';
    flt.frequency.value = 195;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.25);
    gain.gain.setValueAtTime(0.125, now + Math.max(0.35, dur - 0.42));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.06);

    motor.connect(flt);
    motor2.connect(flt);
    flt.connect(gain);
    this.routeOutput(gain, 0.28, 0);

    motor.start(now);
    motor2.start(now);
    motor.stop(now + dur + 0.1);
    motor2.stop(now + dur + 0.1);

    this.playPinkNoiseSlice(now + 0.05, Math.max(0.8, dur - 0.15), 0.1, 'bandpass', 180, 340, 1.1, 0.32, 0, 0.22);
    this.playPinkNoiseSlice(now + Math.max(0.2, dur - 0.18), 0.14, 0.16, 'lowpass', 165, 62, 1.0, 0.36, 0, 0.005);
  }

  playElevatorFloorTick(up = true): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playBellPartial(up ? 740 : 620, 0.09, 0.035, now, 0.35);
    this.playPinkNoiseSlice(now, 0.025, 0.06, 'bandpass', 1200, 750, 2.0, 0.22, 0, 0.002);
  }

  playElevatorDing(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playBellPartial(1046.5, 0.92, 0.098, now, 0.56);
    this.playBellPartial(2093.0, 0.48, 0.03, now, 0.52);
    this.playBellPartial(1318.51, 1.02, 0.08, now + 0.14, 0.56);
    this.playBellPartial(2637.02, 0.45, 0.022, now + 0.14, 0.52);
  }

  playPuzzleAction(kind: SoundEffectKind, pitch = 480): void {
    if (kind === 'fail') {
      this.playPuzzleFail();
      return;
    }
    if (kind === 'pipe') {
      this.playPipeTurn(pitch);
      return;
    }
    if (kind === 'gear') {
      this.playGearTurn(pitch);
      return;
    }
    if (kind === 'digit') {
      this.playKeypadPress(pitch);
      return;
    }
    this.playPuzzleClick(pitch);
  }

  private playPipeTurn(pitch = 420): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const base = Math.max(220, Math.min(720, pitch));
    // Copper wrench click + hollow pipe resonance + water pressure rush
    this.playPinkNoiseSlice(now, 0.032, 0.14, 'bandpass', 1450, 720, 2.0, 0.25, 0, 0.002);
    this.playBellPartial(base, 0.14, 0.048, now + 0.008, 0.32);
    this.playBellPartial(base * 1.62, 0.1, 0.02, now + 0.008, 0.34);
    this.playPinkNoiseSlice(now + 0.015, 0.085, 0.058, 'bandpass', 620, 1080, 1.8, 0.24, 0, 0.015);
  }

  private playGearTurn(pitch = 420): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const base = Math.max(200, Math.min(820, pitch));
    // Two-stage heavy toothed brass ratchet catch + iron housing thunk
    this.playPinkNoiseSlice(now, 0.022, 0.15, 'bandpass', 2100, 1100, 2.5, 0.2, 0, 0.001);
    this.playPinkNoiseSlice(now + 0.028, 0.026, 0.11, 'bandpass', 1650, 860, 2.2, 0.22, 0, 0.002);

    const thunk = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    thunk.type = 'triangle';
    thunk.frequency.setValueAtTime(base * 0.52, now + 0.01);
    thunk.frequency.exponentialRampToValueAtTime(base * 0.24, now + 0.065);
    g.gain.setValueAtTime(0.11, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.072);
    thunk.connect(g);
    this.routeOutput(g, 0.22, 0);
    thunk.start(now + 0.01);
    thunk.stop(now + 0.08);

    this.playBellPartial(base * 1.15, 0.11, 0.036, now + 0.022, 0.28);
  }

  private playKeypadPress(pitch = 560): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const base = Math.max(300, Math.min(1100, pitch));
    // Crisp tactile micro-switch click + soft intercom tone
    this.playPinkNoiseSlice(now, 0.014, 0.13, 'bandpass', 2600, 1500, 2.4, 0.12, 0, 0.001);
    this.playBellPartial(base, 0.07, 0.042, now + 0.003, 0.2);
  }

  playPuzzleClick(pitch = 480): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const base = Math.max(180, Math.min(1400, pitch));
    this.playPinkNoiseSlice(now, 0.022, 0.12, 'bandpass', base * 2.4, base * 1.1, 2.2, 0.18, 0, 0.001);

    const body = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(base * 0.72, now);
    body.frequency.exponentialRampToValueAtTime(base * 0.38, now + 0.036);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    body.connect(g);
    this.routeOutput(g, 0.16, 0);
    body.start(now);
    body.stop(now + 0.048);
  }

  playPuzzleSolve(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Multi-tumbler brass latch sequence + pressurized valve release + warm resolution chord
    [0, 0.055, 0.11].forEach((off, i) => {
      this.playPinkNoiseSlice(now + off, 0.036, 0.12, 'bandpass', 1450 + i * 320, 720, 2.0, 0.26, 0, 0.002);
    });
    this.playPinkNoiseSlice(now + 0.14, 0.4, 0.08, 'highpass', 1250, 880, 1.0, 0.4, 0, 0.035);
    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((freq, idx) => {
      this.playBellPartial(freq, 0.72, 0.062, now + 0.15 + idx * 0.068, 0.5);
    });
  }

  playPuzzleFail(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playPinkNoiseSlice(now, 0.065, 0.14, 'bandpass', 640, 240, 1.6, 0.24, 0, 0.003);
    [165, 224].forEach((f, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.68, t + 0.16);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
      osc.connect(gain);
      this.routeOutput(gain, 0.26, 0);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playStalkerAlert(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playPaChime(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playEmergencyCodeAlarm(_variant: 'blue' | 'amber' | 'crimson'): void {
    // Disabled: only walking and item/object sounds play.
  }

  playBreakerTrip(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playBreakerReset(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playPinkNoiseSlice(now, 0.042, 0.24, 'bandpass', 1400, 580, 1.8, 0.3, 0, 0.002);
    this.playBellPartial(240, 0.09, 0.095, now, 0.25);

    const ballast = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    ballast.type = 'sine';
    ballast.frequency.setValueAtTime(98, now + 0.08);
    ballast.frequency.exponentialRampToValueAtTime(295, now + 0.45);
    g.gain.setValueAtTime(0.001, now + 0.08);
    g.gain.linearRampToValueAtTime(0.085, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
    ballast.connect(g);
    this.routeOutput(g, 0.35, 0);
    ballast.start(now + 0.08);
    ballast.stop(now + 0.52);
  }

  playPaperRustle(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playPinkNoiseSlice(now, 0.13, 0.16, 'bandpass', 2400, 3200, 1.4, 0.12, 0.1, 0.015);
    this.playPinkNoiseSlice(now + 0.07, 0.15, 0.12, 'bandpass', 1900, 2600, 1.6, 0.14, -0.08, 0.02);
    this.playPinkNoiseSlice(now + 0.14, 0.11, 0.08, 'bandpass', 2700, 2100, 1.5, 0.12, 0.04, 0.018);
  }

  playCabinetCreak(): void {
    this.playCreak();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playPinkNoiseSlice(now + 0.22, 0.045, 0.12, 'bandpass', 920, 420, 2.0, 0.28, 0, 0.003);
  }

  playNpcVoice(_tone: 'male' | 'female' | 'deep'): void {
    // Disabled: only walking and item/object sounds play.
  }

  playKnockout(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playTimeWarp(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playGasp(): void {
    // Disabled: only walking and item/object sounds play.
  }

  playMergePortal(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [220, 329.63, 440, 659.25, 880].forEach((f, idx) => {
      this.playBellPartial(f, 0.9, 0.068, now + idx * 0.09, 0.65);
    });
  }

  speakTr(_text: string, _opts?: { pitch?: number; rate?: number; interrupt?: boolean }): void {
    // Speech synthesis disabled: only walking and item/object sounds play.
  }

  private playBellPartial(
    freq: number,
    dur: number,
    vol: number,
    startTime: number,
    wet = 0.4
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2.0;
    oGain.gain.value = 0.18;

    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);

    osc.connect(gain);
    overtone.connect(oGain);
    oGain.connect(gain);
    this.routeOutput(gain, wet, 0);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + dur + 0.03);
    overtone.stop(startTime + dur + 0.03);
  }

  dispose(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}
