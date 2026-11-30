import type { ClauseLinkPair, ProposalStatus } from "../config/chorus";

// Warm harmonic silk-chord palette (D Lydian / nocturnal chamber strings)
const SILK_NOTES = [293.66, 369.99, 440.0, 554.37, 587.33];

class ChorusAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private lastHoverMs = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.playTone(ctx, 293.66, 0.025, 0.9, 0, "sine", 1100);
        this.playTone(ctx, 440.0, 0.02, 1.05, 0.06, "triangle", 1400);
        this.playTone(ctx, 587.33, 0.015, 1.15, 0.12, "sine", 1800);
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    peakGain: number,
    duration: number,
    delay = 0,
    type: OscillatorType = "sine",
    cutoffHz = 1200,
    endFreq?: number
  ): void {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.Q.setValueAtTime(1.8, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playClauseHover(severity: ClauseLinkPair["severity"]): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 130) return;
    this.lastHoverMs = nowMs;

    if (severity === "breach") {
      this.playTone(ctx, 311.13, 0.022, 0.45, 0, "triangle", 950, 293.66);
    } else if (severity === "amendment") {
      this.playTone(ctx, 392.0, 0.02, 0.5, 0, "sine", 1200);
    } else {
      this.playTone(ctx, 587.33, 0.018, 0.55, 0, "sine", 1600);
    }
  }

  public playCarouselStep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 220.0, 0.024, 0.36, 0, "sine", 780, 293.66);
    this.playTone(ctx, 440.0, 0.014, 0.42, 0.03, "triangle", 1300);
  }

  public playSilkResonance(stepIndex = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const idx = Math.max(0, Math.min(SILK_NOTES.length - 1, stepIndex));
    const base = SILK_NOTES[idx];
    this.playTone(ctx, base, 0.024, 0.72, 0, "sine", 1400);
    this.playTone(ctx, base * 1.5, 0.014, 0.85, 0.05, "triangle", 1800);
  }

  public playVerdictRuling(status: ProposalStatus): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (status === "VETOED") {
      // Deep constitutional veto chime with crisp dissonant tension
      this.playTone(ctx, 146.83, 0.048, 0.95, 0, "sawtooth", 440, 73.42);
      this.playTone(ctx, 311.13, 0.026, 0.65, 0.04, "triangle", 920, 277.18);
      this.playTone(ctx, 233.08, 0.024, 0.82, 0.14, "sine", 680);
      return;
    }

    const chord =
      status === "COMPLIANT"
        ? [293.66, 369.99, 440.0, 587.33, 739.99]
        : [293.66, 329.63, 440.0, 523.25];

    chord.forEach((hz, i) => {
      this.playTone(
        ctx,
        hz,
        0.026 - i * 0.003,
        1.25,
        i * 0.06,
        "sine",
        1700
      );
    });
  }
}

export const chorusAudio = new ChorusAudioEngine();
