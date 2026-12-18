// Opt-in stadium sound, made with the browser's audio engine (no sound files). Off until someone turns it on.
// A score going up gets a crowd swell; a big jump (a touchdown or more) also gets an air horn.
const KEY = "pf-sound";
let ctx: AudioContext | null = null;

export const soundOn = () => typeof window !== "undefined" && window.localStorage.getItem(KEY) === "1";

function engine(): AudioContext | null {
  if (typeof window === "undefined") return null;
  ctx ??= new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Call from a click: turns sound on or off and wakes the audio engine, which browsers only allow after a click. */
export function setSound(on: boolean) {
  window.localStorage.setItem(KEY, on ? "1" : "0");
  if (on) {
    engine();
    swell(0.6, 0.12);
  }
}

/** Wake the audio engine on the first click of a visit when sound was left on last time. */
export function wakeSound() {
  if (soundOn()) engine();
}

function swell(seconds: number, level: number) {
  const c = engine();
  if (!c || c.state !== "running") return;
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown noise: a rumble like a far-off crowd
    d[i] = last * 3.5;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 700;
  band.Q.value = 0.6;
  const gain = c.createGain();
  const t = c.currentTime;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + seconds * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(band).connect(gain).connect(c.destination);
  src.start(t);
}

function horn() {
  const c = engine();
  if (!c || c.state !== "running") return;
  const t = c.currentTime;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
  gain.gain.setValueAtTime(0.12, t + 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  gain.connect(c.destination);
  for (const f of [233, 311, 466]) {
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    o.connect(gain);
    o.start(t);
    o.stop(t + 0.85);
  }
}

/** A team's live score went up by `delta` points. */
export function scoreUp(delta: number) {
  if (delta <= 0 || !soundOn()) return;
  swell(delta >= 6 ? 2.6 : 1.4, delta >= 6 ? 0.3 : 0.16);
  if (delta >= 6) horn();
}
