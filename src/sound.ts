import { MUTE_STORAGE_KEY } from './constants';

let audioCtx: AudioContext | null = null;
let muted = loadMutedState();

function loadMutedState(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function toggleMuted(): boolean {
  muted = !muted;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors.
  }
  return muted;
}

function getAudioContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  startFreq: number,
  endFreq: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0,
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + durationSec);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + durationSec + 0.01);
  } catch {
    // Ignore audio errors when autoplay is restricted.
  }
}

export function playFlapSound(): void {
  playTone(260, 540, 0.085, 'sine', 0.11);
  playTone(180, 320, 0.06, 'triangle', 0.05);
}

export function playScoreSound(isMilestone = false): void {
  // Classic two-tone arcade point chime (B5 -> E6)
  playTone(987.77, 987.77, 0.075, 'triangle', 0.11, 0);
  playTone(1318.51, 1318.51, 0.16, 'triangle', 0.13, 0.065);
  if (isMilestone) {
    playTone(1567.98, 1567.98, 0.22, 'sine', 0.1, 0.15);
  }
}

export function playHitSound(): void {
  playTone(210, 55, 0.18, 'sawtooth', 0.14, 0);
  playTone(130, 48, 0.24, 'square', 0.08, 0.04);
}

export function playClickSound(): void {
  playTone(540, 720, 0.05, 'sine', 0.08);
}
