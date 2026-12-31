/** Âm thanh tổng hợp bằng Web Audio, không cần tệp nào. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let crowd: { gain: GainNode; stop: () => void } | null = null;
let noise: AudioBuffer | null = null;
let on = true;

function ready(): AudioContext | null {
  if (!on) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
        d[i] = last * 4;
      }
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function setSound(v: boolean): void {
  on = v;
  if (!v) stopCrowd();
}

function blast(at: number, len: number): void {
  const c = ctx!;
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.16, at + 0.02);
  g.gain.setValueAtTime(0.16, at + len - 0.04);
  g.gain.linearRampToValueAtTime(0, at + len);
  g.connect(master!);
  // Hai tần số sát nhau và rung nhanh tạo tiếng còi trọng tài.
  for (const f of [2350, 2480]) {
    const o = c.createOscillator();
    const v = c.createOscillator();
    const vg = c.createGain();
    o.type = 'square';
    o.frequency.value = f;
    v.frequency.value = 38;
    vg.gain.value = 60;
    v.connect(vg).connect(o.frequency);
    const lp = c.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = f;
    lp.Q.value = 4;
    o.connect(lp).connect(g);
    o.start(at);
    v.start(at);
    o.stop(at + len);
    v.stop(at + len);
  }
}

export function whistle(times: number): void {
  const c = ready();
  if (!c) return;
  let t = c.currentTime + 0.02;
  for (let i = 0; i < times; i++) {
    const len = i === times - 1 ? 0.55 : 0.22;
    blast(t, len);
    t += len + 0.12;
  }
}

/** Tiếng khán đài nền, to nhỏ theo diễn biến. */
export function startCrowd(): void {
  const c = ready();
  if (!c || crowd) return;
  const src = c.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 520;
  bp.Q.value = 0.5;
  const g = c.createGain();
  g.gain.value = 0.05;
  src.connect(bp).connect(g).connect(master!);
  src.start();
  crowd = { gain: g, stop: () => src.stop() };
}

export function stopCrowd(): void {
  crowd?.stop();
  crowd = null;
}

export function crowdSwell(level: number, secs: number): void {
  const c = ready();
  if (!c || !crowd) return;
  const g = crowd.gain.gain;
  const t = c.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(level, t + 0.18);
  g.exponentialRampToValueAtTime(0.05, t + secs);
}

function drum(at: number, f: number, vol: number): void {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(f, at);
  o.frequency.exponentialRampToValueAtTime(f * 0.45, at + 0.16);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
  o.connect(g).connect(master!);
  o.start(at);
  o.stop(at + 0.24);
}

/** Bàn thắng: khán đài òa lên cùng một hồi trống hội. */
export function goalSound(mine: boolean): void {
  const c = ready();
  if (!c) return;
  crowdSwell(mine ? 0.75 : 0.3, mine ? 4 : 2);
  if (!mine) return;
  const t = c.currentTime + 0.05;
  [0, 0.18, 0.36, 0.5, 0.64, 0.92].forEach((d, i) => drum(t + d, i === 5 ? 120 : 165, 0.6));
}

export function thud(): void {
  const c = ready();
  if (c) drum(c.currentTime, 190, 0.35);
}
