// Ambient background music controller for the OUIPANNELS Welcome experience.
// Plays YouTube track 20GCc_Ey-D0 ("CHIHIRO" Slowed + Reverb ambient) with
// smooth sine-eased fade-in and fade-out transitions, plus a warm E-minor
// Web Audio fallback if embedded YouTube playback is blocked or unavailable.

const TARGET_VIDEO_ID = '20GCc_Ey-D0';
export const DEFAULT_WELCOME_VOLUME_PCT = 18;
const WEB_AUDIO_MAX_GAIN = 0.24; // Audible warm level at 100% slider scaled proportionally
const FADE_IN_DURATION_MS = 2200;
const FADE_OUT_DURATION_MS = 1800;

interface YTPlayer {
  setVolume: (vol: number) => void;
  mute?: () => void;
  unMute?: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  destroy: () => void;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height: string | number;
          width: string | number;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number; target: YTPlayer }) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayer;
      PlayerState?: {
        PLAYING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

class LightChihiroSoundtrack {
  private active = false;
  private fadingOut = false;
  private muted = false;
  private userUnlocked = false;
  private targetVolumePct = DEFAULT_WELCOME_VOLUME_PCT;
  private hostEl: HTMLElement | null = null;

  // YouTube state
  private ytPlayer: YTPlayer | null = null;
  private ytReady = false;
  private ytPlaying = false;
  private currentYtVol = 0;
  private ytFadeRafId: number | null = null;
  private fallbackTimer: number | null = null;

  // Web Audio Fallback state
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private schedulerTimer: number | null = null;
  private cleanupTimer: number | null = null;
  private stepIdx = 0;

  public setHostElement(el: HTMLElement | null) {
    this.hostEl = el;
    if (el && this.active && !this.ytPlayer) {
      this.mountYouTubePlayer();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.animateYouTubeVolume(0, 260);
      if (this.ytPlayer && this.ytReady) {
        try {
          this.ytPlayer.mute?.();
        } catch {
          // Ignore
        }
      }
      if (this.ctx && this.masterGain) {
        this.rampWebAudioGain(0.0001, 0.25);
      }
    } else {
      this.userUnlocked = true;
      if (this.active) {
        if (this.ytPlayer && this.ytReady) {
          try {
            this.ytPlayer.unMute?.();
            this.ytPlayer.playVideo();
          } catch {
            // Ignore
          }
          this.animateYouTubeVolume(this.targetVolumePct, 650);
        }
        if (this.ctx && this.masterGain) {
          if (this.ctx.state === 'suspended') {
            void this.ctx.resume();
          }
          this.rampWebAudioGain(this.getTargetWebGain(), 0.65);
        } else if (!this.ytPlaying) {
          this.startWebAudioFallback();
        }
      }
    }
  }

  public setVolumePercent(pct: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.targetVolumePct = clamped;
    if (!this.active || this.muted) return;

    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.unMute?.();
        this.ytPlayer.setVolume(clamped);
      } catch {
        // Ignore
      }
      this.currentYtVol = clamped;
    }
    if (this.ctx && this.masterGain) {
      this.rampWebAudioGain(this.getTargetWebGain(), 0.15);
    }
  }

  private getTargetWebGain(): number {
    if (this.muted || this.targetVolumePct <= 0) return 0.0001;
    // Scale gently: 18% -> ~0.16, 100% -> 0.28 so laptop speakers hear it cleanly
    const normalized = this.targetVolumePct / 100;
    return Math.max(0.0001, 0.06 + normalized * WEB_AUDIO_MAX_GAIN);
  }

  public start(forceFromGesture = false) {
    if (forceFromGesture) {
      this.userUnlocked = true;
    }
    const wasAlreadyActive = this.active && !this.fadingOut;
    this.active = true;
    this.fadingOut = false;

    if (this.cleanupTimer) {
      window.clearTimeout(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    this.mountYouTubePlayer();

    if (this.ytReady && this.ytPlayer) {
      try {
        if (!this.muted) {
          this.ytPlayer.unMute?.();
          if (!wasAlreadyActive) {
            this.ytPlayer.setVolume(Math.round(this.currentYtVol));
          }
          this.ytPlayer.playVideo();
          this.animateYouTubeVolume(this.targetVolumePct, FADE_IN_DURATION_MS);
        }
      } catch {
        // Handled by unlockWithGesture / Web Audio fallback
      }
    }

    if (this.ctx && this.masterGain) {
      if (this.ctx.state === 'suspended' && this.userUnlocked) {
        void this.ctx.resume();
      }
      this.rampWebAudioGain(
        this.muted ? 0.0001 : this.getTargetWebGain(),
        FADE_IN_DURATION_MS / 1000,
      );
    }

    if (this.fallbackTimer) window.clearTimeout(this.fallbackTimer);
    this.fallbackTimer = window.setTimeout(() => {
      if (this.active && !this.ytPlaying && !this.muted) {
        this.startWebAudioFallback();
      }
    }, forceFromGesture ? 600 : 1800);
  }

  public unlockWithGesture() {
    this.userUnlocked = true;
    if (!this.active || this.muted) return;

    this.mountYouTubePlayer();

    if (this.ytReady && this.ytPlayer && !this.ytPlaying) {
      try {
        this.ytPlayer.unMute?.();
        this.ytPlayer.setVolume(Math.round(this.currentYtVol || 1));
        this.ytPlayer.playVideo();
        this.animateYouTubeVolume(this.targetVolumePct, FADE_IN_DURATION_MS);
      } catch {
        // Fallback handles blocked YT playback
      }
    }

    if (!this.ytPlaying) {
      if (!this.ctx) {
        this.startWebAudioFallback();
      }
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          void this.ctx.resume().then(() => {
            if (this.active && !this.muted && this.masterGain) {
              this.rampWebAudioGain(
                this.getTargetWebGain(),
                FADE_IN_DURATION_MS / 1000,
              );
            }
          });
        } else if (this.masterGain) {
          this.rampWebAudioGain(
            this.getTargetWebGain(),
            FADE_IN_DURATION_MS / 1000,
          );
        }
      }
    }
  }

  public stop() {
    if (!this.active && this.fadingOut) return;

    this.active = false;
    this.fadingOut = true;

    if (this.fallbackTimer) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }

    if (this.ytPlayer && this.ytPlaying) {
      this.animateYouTubeVolume(0, FADE_OUT_DURATION_MS, () => {
        if (!this.active && this.ytPlayer) {
          try {
            this.ytPlayer.pauseVideo();
          } catch {
            // Ignore cleanup errors
          }
          this.ytPlaying = false;
        }
      });
    } else if (this.ytPlayer) {
      try {
        this.ytPlayer.setVolume(0);
        this.ytPlayer.pauseVideo();
      } catch {
        // Ignore
      }
      this.ytPlaying = false;
      this.currentYtVol = 0;
    }

    if (this.ctx && this.masterGain) {
      this.rampWebAudioGain(0.0001, FADE_OUT_DURATION_MS / 1000);

      if (this.cleanupTimer) window.clearTimeout(this.cleanupTimer);
      this.cleanupTimer = window.setTimeout(() => {
        if (this.active) return;
        this.fadingOut = false;
        if (this.schedulerTimer) {
          window.clearInterval(this.schedulerTimer);
          this.schedulerTimer = null;
        }
        const closingCtx = this.ctx;
        this.ctx = null;
        this.masterGain = null;
        if (closingCtx) {
          void closingCtx.close().catch(() => {});
        }
      }, FADE_OUT_DURATION_MS + 150);
    } else {
      this.fadingOut = false;
    }
  }

  public isPlayingAudible(): boolean {
    return this.active && !this.muted && (this.ytPlaying || (this.ctx?.state === 'running'));
  }

  private animateYouTubeVolume(
    targetVol: number,
    durationMs: number,
    onDone?: () => void,
  ) {
    if (this.ytFadeRafId !== null) {
      cancelAnimationFrame(this.ytFadeRafId);
      this.ytFadeRafId = null;
    }

    const startVol = this.currentYtVol;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / Math.max(1, durationMs));
      const eased = easeInOutSine(progress);
      this.currentYtVol = startVol + (targetVol - startVol) * eased;

      if (this.ytPlayer && this.ytReady) {
        try {
          this.ytPlayer.setVolume(Math.round(this.currentYtVol));
        } catch {
          // Ignore
        }
      }

      if (progress < 1) {
        this.ytFadeRafId = requestAnimationFrame(step);
      } else {
        this.ytFadeRafId = null;
        this.currentYtVol = targetVol;
        if (targetVol === 0) {
          this.fadingOut = false;
        }
        if (onDone) onDone();
      }
    };

    this.ytFadeRafId = requestAnimationFrame(step);
  }

  private rampWebAudioGain(targetGain: number, durationSec: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      const current = Math.max(0.0001, this.masterGain.gain.value);
      this.masterGain.gain.setValueAtTime(current, now);
      this.masterGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, targetGain),
        now + Math.max(0.05, durationSec),
      );
    } catch {
      // Ignore
    }
  }

  private mountYouTubePlayer() {
    if (typeof window === 'undefined' || this.ytPlayer || !this.hostEl) return;

    const createPlayer = () => {
      if (!window.YT?.Player || this.ytPlayer || !this.hostEl) return;
      this.hostEl.innerHTML = '';
      const host = document.createElement('div');
      this.hostEl.appendChild(host);

      this.ytPlayer = new window.YT.Player(host, {
        height: 112,
        width: 200,
        videoId: TARGET_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          playlist: TARGET_VIDEO_ID,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
          enablejsapi: 1,
        },
        events: {
          onReady: (e) => {
            this.ytReady = true;
            this.currentYtVol = 0;
            try {
              const iframe = e.target.getIframe?.();
              if (iframe) {
                iframe.setAttribute(
                  'allow',
                  'autoplay; encrypted-media; picture-in-picture',
                );
              }
            } catch {
              // Ignore
            }
            e.target.setVolume(0);
            if (this.active && !this.muted) {
              if (this.userUnlocked) {
                e.target.unMute?.();
              }
              e.target.playVideo();
            } else {
              e.target.pauseVideo();
            }
          },
          onStateChange: (e) => {
            const playingCode = window.YT?.PlayerState?.PLAYING ?? 1;
            if (e.data === playingCode) {
              if (!this.active) {
                e.target.setVolume(0);
                e.target.pauseVideo();
                return;
              }
              this.ytPlaying = true;
              if (!this.muted) {
                e.target.unMute?.();
                this.animateYouTubeVolume(
                  this.targetVolumePct,
                  FADE_IN_DURATION_MS,
                );
              }
              this.stopWebAudioFallbackSlowly();
            } else if (e.data === 2 || e.data === 0) {
              this.ytPlaying = false;
            }
          },
          onError: () => {
            this.ytPlaying = false;
            if (this.active && !this.muted) {
              this.startWebAudioFallback();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
      return;
    }

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      createPlayer();
    };

    if (!document.getElementById('yt-iframe-api-script')) {
      const script = document.createElement('script');
      script.id = 'yt-iframe-api-script';
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        if (this.active && !this.muted) this.startWebAudioFallback();
      };
      document.head.appendChild(script);
    }
  }

  private stopWebAudioFallbackSlowly() {
    if (this.ctx && this.masterGain) {
      this.rampWebAudioGain(0.0001, 1.0);
      window.setTimeout(() => {
        if (this.ytPlaying && this.ctx) {
          if (this.schedulerTimer) {
            window.clearInterval(this.schedulerTimer);
            this.schedulerTimer = null;
          }
          const oldCtx = this.ctx;
          this.ctx = null;
          this.masterGain = null;
          void oldCtx.close().catch(() => {});
        }
      }, 1100);
    }
  }

  private createLushReverbBuffer(ctx: AudioContext): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * 3.6);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.7);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    return impulse;
  }

  private startWebAudioFallback() {
    if (!this.active || this.muted || this.ctx || typeof window === 'undefined') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    if (ctx.state === 'running') {
      this.rampWebAudioGain(this.getTargetWebGain(), FADE_IN_DURATION_MS / 1000);
    } else if (this.userUnlocked) {
      void ctx.resume().then(() => {
        if (this.active && !this.muted && this.masterGain) {
          this.rampWebAudioGain(
            this.getTargetWebGain(),
            FADE_IN_DURATION_MS / 1000,
          );
        }
      });
    }

    const reverb = ctx.createConvolver();
    reverb.buffer = this.createLushReverbBuffer(ctx);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.52;
    reverb.connect(reverbGain);
    reverbGain.connect(master);

    const dryBus = ctx.createGain();
    dryBus.gain.value = 0.58;
    dryBus.connect(master);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1100;
    padFilter.Q.value = 0.7;
    padFilter.connect(dryBus);
    padFilter.connect(reverb);

    // E Minor slowed + reverb progression (Em9 -> Cmaj9 -> Gmaj7 -> Am9)
    const chords = [
      {
        bass: 82.41,
        pad: [164.81, 246.94, 293.66, 369.99],
        spark: [659.25, 587.33],
      },
      {
        bass: 65.41,
        pad: [130.81, 196.0, 246.94, 293.66],
        spark: [493.88, 587.33],
      },
      {
        bass: 98.0,
        pad: [196.0, 246.94, 293.66, 369.99],
        spark: [739.99, 587.33],
      },
      {
        bass: 110.0,
        pad: [164.81, 220.0, 261.63, 329.63],
        spark: [523.25, 659.25],
      },
    ];

    const stepMs = 365;
    this.stepIdx = 0;

    const triggerStep = () => {
      if (!this.active && !this.fadingOut) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const barStep = this.stepIdx % 16;
      const chord = chords[Math.floor(this.stepIdx / 16) % chords.length];

      if (barStep % 2 === 0) {
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        const subLP = this.ctx.createBiquadFilter();
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(chord.bass, now);
        subLP.type = 'lowpass';
        subLP.frequency.value = 210;
        const accent = barStep === 0 ? 0.34 : 0.2;
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(accent, now + 0.04);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        subOsc.connect(subLP);
        subLP.connect(subGain);
        subGain.connect(dryBus);
        subGain.connect(reverb);
        subOsc.start(now);
        subOsc.stop(now + 0.4);
      }

      if (barStep === 0) {
        chord.pad.forEach((freq, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 1.0);
          g.gain.exponentialRampToValueAtTime(0.001, now + 5.7);
          osc.connect(g);
          g.connect(padFilter);
          osc.start(now);
          osc.stop(now + 5.85);
        });
      }

      if (barStep === 4 || barStep === 12) {
        const note = chord.spark[barStep === 4 ? 0 : 1];
        const bell = this.ctx.createOscillator();
        const bellGain = this.ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(note, now);
        bellGain.gain.setValueAtTime(0.0001, now);
        bellGain.gain.linearRampToValueAtTime(0.06, now + 0.06);
        bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);
        bell.connect(bellGain);
        bellGain.connect(reverb);
        bell.start(now);
        bell.stop(now + 2.5);
      }

      this.stepIdx++;
    };

    triggerStep();
    this.schedulerTimer = window.setInterval(triggerStep, stepMs);
  }
}

export const chihiroSoundtrack = new LightChihiroSoundtrack();
