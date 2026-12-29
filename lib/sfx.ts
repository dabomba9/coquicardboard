// Tiny retro sound effects, synthesized with the Web Audio API (no audio files).
// Muted by DEFAULT — sound only plays once the user opts in via the nav toggle.
// State is module-level (singleton) and persisted in localStorage.

let ctx: AudioContext | null = null;
let muted = true;
let initialized = false;

function ensureInit() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  muted = localStorage.getItem("cc.sfx") !== "on"; // default muted unless explicitly "on"
}

export function isMuted(): boolean {
  ensureInit();
  return muted;
}

export function setMuted(next: boolean) {
  ensureInit();
  muted = next;
  if (typeof window !== "undefined") localStorage.setItem("cc.sfx", next ? "off" : "on");
}

function audioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume(); // satisfy autoplay policy after a gesture
  return ctx;
}

// One blip with a quick attack + exponential decay. Square by default (the classic chiptune
// voice); triangle is softer and used for low "thud" and sparkle notes.
function blip(freq: number, dur: number, when = 0, gain = 0.06, type: OscillatorType = "square") {
  const c = audioCtx();
  if (!c) return;
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Menu move/select — a single short blip. Throttled so sweeping a dense card
 *  grid blips pleasantly instead of machine-gunning. */
let lastSelectAt = 0;
export function playSelect() {
  if (isMuted()) return;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastSelectAt < 60) return;
  lastSelectAt = now;
  blip(660, 0.08);
}

/** Confirm / quick-add — a rising two-note chirp. */
export function playConfirm() {
  if (isMuted()) return;
  blip(523, 0.07, 0);
  blip(784, 0.1, 0.07);
}

/** Tier complete — a little victory arpeggio. */
export function playFanfare() {
  if (isMuted()) return;
  [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.14, i * 0.1, 0.07));
}

// ---- Sound recipes -------------------------------------------------------------------------
// Each effect is data: [frequency Hz, duration s, start offset s, gain?, wave?]. Kept separate
// from playback so the set can be sanity-checked in tests (audible range, short, rising/falling).
export type Note = [freq: number, dur: number, when: number, gain?: number, type?: OscillatorType];

export const RECIPES = {
  /** Something went wrong / not allowed — two falling low notes. */
  error: [[220, 0.12, 0, 0.07], [147, 0.2, 0.11, 0.07]],
  /** Undo / remove — a short falling pair, gentler than error. */
  undo: [[587, 0.07, 0], [392, 0.1, 0.07]],
  /** Switch on / off (compare picks, toggles). */
  on: [[698, 0.06, 0], [880, 0.08, 0.05]],
  off: [[523, 0.06, 0], [349, 0.08, 0.05]],
  /** Menu opens / closes. */
  open: [[392, 0.05, 0], [587, 0.07, 0.04]],
  close: [[587, 0.05, 0], [392, 0.07, 0.04]],
  /** Level up — a longer climbing run ending on a held, sparkling top note. */
  levelUp: [[392, 0.1, 0], [494, 0.1, 0.09], [587, 0.1, 0.18], [784, 0.1, 0.27], [988, 0.12, 0.36], [1175, 0.45, 0.46, 0.07], [1568, 0.4, 0.46, 0.03, "triangle"]],
} satisfies Record<string, Note[]>;

function play(notes: Note[]) {
  if (isMuted()) return;
  for (const [f, d, w, g, t] of notes) blip(f, d, w, g ?? 0.06, t ?? "square");
}

export const playError = () => play(RECIPES.error);
export const playUndo = () => play(RECIPES.undo);
export const playToggle = (on: boolean) => play(on ? RECIPES.on : RECIPES.off);
export const playOpen = () => play(RECIPES.open);
export const playClose = () => play(RECIPES.close);
export const playLevelUp = () => play(RECIPES.levelUp);
