// Retours sensoriels de la séance : vibration, bips synthétisés (Web Audio, aucun fichier audio) et écran allumé.

let ctx: AudioContext | null = null;

type AudioCtor = typeof AudioContext;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) ctx = new Ctor();
    return ctx;
  } catch {
    return null;
  }
}

/**
 * À appeler dans un geste de l'utilisateur (validation d'une série) : les navigateurs, surtout iPhone,
 * n'autorisent le son qu'après une interaction. Le bip de fin de repos fonctionne ensuite tout seul.
 */
export function primeAudio(): void {
  const c = getContext();
  if (c && c.state === 'suspended') void c.resume();
}

function tone(frequency: number, startIn: number, duration: number, volume = 0.18): void {
  const c = getContext();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  osc.connect(gain);
  gain.connect(c.destination);
  const t0 = c.currentTime + startIn;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* non supporté (iPhone) */
  }
}

/** Fin du repos : trois bips ascendants et une vibration. */
export function restOverAlert(): void {
  primeAudio();
  tone(784, 0, 0.18);
  tone(784, 0.25, 0.18);
  tone(1175, 0.5, 0.35);
  vibrate([200, 100, 200, 100, 350]);
}

/** Petit tic pour le compte à rebours 3-2-1. */
export function countdownTick(): void {
  tone(660, 0, 0.08, 0.12);
  vibrate(30);
}

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}
