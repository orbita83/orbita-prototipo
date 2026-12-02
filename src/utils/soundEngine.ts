/**
 * Web Audio API synthesizer for gentle cosmic sound effects & ambient focus soundscapes.
 * Zero external MP3 dependencies; works offline and respects user mute preference.
 */

class CosmicSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambientNodes: {
    stop: () => void;
  } | null = null;

  public setEnabled(value: boolean) {
    this.enabled = value;
    if (!value) {
      this.stopAmbient();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine',
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  /** Subtle tactile tap for tabs and filters */
  public playSoftClick() {
    this.playTone(420, 0, 0.055, 0.04, 'triangle');
  }

  /** Warm ascending pentatonic chime when completing a task or routine */
  public playTaskComplete() {
    this.playTone(523.25, 0, 0.22, 0.08, 'sine'); // C5
    this.playTone(659.25, 0.07, 0.25, 0.08, 'sine'); // E5
    this.playTone(783.99, 0.14, 0.38, 0.09, 'triangle'); // G5
    this.playTone(1046.5, 0.22, 0.45, 0.05, 'sine'); // C6 shimmer
  }

  /** Soft descending two-note tone for undo / uncheck */
  public playUndo() {
    this.playTone(523.25, 0, 0.14, 0.05, 'sine');
    this.playTone(392.0, 0.08, 0.2, 0.05, 'sine');
  }

  /** Resonant celestial chord when lighting a star in a constellation */
  public playStarLight() {
    const chord = [440, 554.37, 659.25, 880, 1108.73]; // A major 9 shimmer
    chord.forEach((freq, idx) => {
      this.playTone(freq, idx * 0.06, 0.75, 0.065 - idx * 0.008, idx % 2 === 0 ? 'sine' : 'triangle');
    });
  }

  /** Grand ascending celestial arpeggio when completing an entire constellation */
  public playConstellationComplete() {
    const notes = [293.66, 369.99, 440.0, 554.37, 659.25, 880.0, 1174.66]; // Dmaj9 luminous climb
    notes.forEach((freq, idx) => {
      this.playTone(
        freq,
        idx * 0.075,
        1.15,
        0.075 - idx * 0.006,
        idx % 2 === 0 ? 'sine' : 'triangle',
      );
    });
    // Warm bass foundation
    this.playTone(146.83, 0.04, 1.5, 0.07, 'sine');
  }

  /** Joyful gentle fanfare for claiming an achievement */
  public playAchievement() {
    this.playTone(587.33, 0, 0.22, 0.08, 'triangle'); // D5
    this.playTone(739.99, 0.09, 0.22, 0.08, 'triangle'); // F#5
    this.playTone(880.0, 0.18, 0.26, 0.09, 'sine'); // A5
    this.playTone(1174.66, 0.28, 0.65, 0.08, 'sine'); // D6
  }

  /** Subtle harmonic chime when crossing a 25% / 50% / 75% formation stage */
  public playStageMilestone(stageIndex: number) {
    const baseNotes = [392.0, 493.88, 587.33]; // G4, B4, D5
    const root = baseNotes[Math.min(Math.max(0, stageIndex - 1), baseNotes.length - 1)];
    this.playTone(root, 0, 0.36, 0.055, 'sine');
    this.playTone(root * 1.5, 0.07, 0.45, 0.04, 'triangle');
  }

  /** Peaceful singing-bowl chime when a focus orbit finishes */
  public playFocusComplete() {
    this.playTone(396, 0, 1.4, 0.09, 'sine');
    this.playTone(594, 0.06, 1.3, 0.05, 'sine');
    this.playTone(792, 0.14, 1.1, 0.04, 'triangle');
  }

  /** Soft continuous ambient soundscape during focus sessions */
  public startAmbient(mode: 'brisa' | 'nebulosa') {
    this.stopAmbient();
    const ctx = this.getContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 1.2);
    masterGain.connect(ctx.destination);

    if (mode === 'brisa') {
      // Filtered brown-like noise (gentle cosmic breeze)
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, ctx.currentTime);

      source.connect(filter);
      filter.connect(masterGain);
      source.start();

      this.ambientNodes = {
        stop: () => {
          try {
            masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
            setTimeout(() => {
              try {
                source.stop();
                source.disconnect();
                masterGain.disconnect();
              } catch {
                // ignore already stopped
              }
            }, 350);
          } catch {
            // ignore
          }
        },
      };
    } else {
      // Soft harmonic nebula pad (two gently detuned low sine waves)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc3.type = 'triangle';

      osc1.frequency.setValueAtTime(146.83, ctx.currentTime); // D3
      osc2.frequency.setValueAtTime(220.0, ctx.currentTime); // A3
      osc3.frequency.setValueAtTime(293.66, ctx.currentTime); // D4

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, ctx.currentTime);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.35, ctx.currentTime);

      osc1.connect(filter);
      osc2.connect(filter);
      osc3.connect(subGain);
      subGain.connect(filter);
      filter.connect(masterGain);

      osc1.start();
      osc2.start();
      osc3.start();

      this.ambientNodes = {
        stop: () => {
          try {
            masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
            setTimeout(() => {
              try {
                osc1.stop();
                osc2.stop();
                osc3.stop();
                masterGain.disconnect();
              } catch {
                // ignore
              }
            }, 400);
          } catch {
            // ignore
          }
        },
      };
    }
  }

  public stopAmbient() {
    if (this.ambientNodes) {
      this.ambientNodes.stop();
      this.ambientNodes = null;
    }
  }
}

export const soundEngine = new CosmicSoundEngine();
