import { CONFIG } from "./config.js";
import { audioContext } from "./audio-context.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

let noiseCache = null;

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function whiteNoise(ctx) {
  if (noiseCache) return noiseCache;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noiseCache = buffer;
  return buffer;
}

function activePattern(random, slots, min, max) {
  const count = min + Math.floor(random() * (max - min + 1));
  const set = new Set();
  while (set.size < Math.min(count, slots)) set.add(Math.floor(random() * slots));
  return set;
}

export function buildLoop(ctx, radio, seed) {
  const p = radio.profile;
  const slots = radio.slots;
  const random = prng(seed);
  const pattern = activePattern(random, slots, p.minActive, p.maxActive);
  const jitter = 0.97 + random() * 0.06;

  const rate = ctx.sampleRate;
  const frame = p.frame * jitter;
  const slotLength = frame / slots;
  const cycles = Math.max(1, Math.round(2 / (frame * p.idleEvery)));
  const frameCount = p.idleEvery * cycles;
  const length = Math.max(1, Math.round(frameCount * frame * rate));

  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  const twoPi = Math.PI * 2;
  const tone = p.tone * (0.9 + random() * 0.2);
  const floorNoise = 0.012;

  for (let i = 0; i < length; i++) {
    const t = i / rate;
    const frameIndex = Math.floor(t / frame);
    const inFrame = t - frameIndex * frame;
    const slot = Math.floor(inFrame / slotLength);

    let level = pattern.has(slot % slots) ? 1 : 0;
    if (frameIndex % p.idleEvery === p.idleEvery - 1) level *= p.idleLevel;

    let sample = (random() * 2 - 1) * floorNoise;
    if (level > 0) {
      const phase = (inFrame - slot * slotLength) / slotLength;
      const env = Math.pow(Math.sin(Math.PI * phase), 0.55) * level;
      const noise = random() * 2 - 1;
      const carrier = Math.sin(twoPi * tone * t);
      sample += env * (noise * p.noise + carrier * (1 - p.noise));
    }
    data[i] = sample;
  }

  return buffer;
}

export function playCarrier({ radio, seed, strength, mix = 1 }) {
  const settings = CONFIG.carrier;
  const ctx = audioContext();
  const random = prng(seed ^ 0x5bd1e995);
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(
    settings.volume * (0.4 + 0.6 * strength) * mix,
    now + 0.5,
  );
  master.connect(ctx.destination);

  const source = ctx.createBufferSource();
  source.buffer = buildLoop(ctx, radio, seed);
  source.loop = true;

  const deficit = clamp(1 - strength, 0, 1);

  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = radio.band.centre;
  band.Q.value = settings.bandQ * (1 + deficit * settings.qNarrow);

  const shelf = ctx.createBiquadFilter();
  shelf.type = "highshelf";
  shelf.frequency.value = 3000;
  shelf.gain.value = -12 * (1 - strength);

  const chop = ctx.createGain();
  chop.gain.value = 1 - settings.chopDepth / 2;
  const chopLfo = ctx.createOscillator();
  const chopDepth = ctx.createGain();
  const [chopMin, chopMax] = radio.profile.chop;
  chopLfo.frequency.value =
    (chopMin + random() * (chopMax - chopMin)) * settings.chopRate;
  chopDepth.gain.value = settings.chopDepth / 2;
  chopLfo.connect(chopDepth).connect(chop.gain);
  chopLfo.start();

  const gate = ctx.createGain();
  gate.gain.value = 1;

  source.connect(band).connect(shelf).connect(chop).connect(gate).connect(master);
  source.start();

  const hiss = ctx.createBufferSource();
  hiss.buffer = whiteNoise(ctx);
  hiss.loop = true;
  const hissBand = ctx.createBiquadFilter();
  hissBand.type = "bandpass";
  hissBand.frequency.value = radio.band.centre * 1.6;
  hissBand.Q.value = 0.4;
  const hissGain = ctx.createGain();
  hissGain.gain.value = deficit * deficit * settings.noise;
  hiss.connect(hissBand).connect(hissGain).connect(master);
  hiss.start();

  const voices = radio.band.tones.length;
  const level = settings.squeal.level / Math.sqrt(voices);

  const squealGain = ctx.createGain();
  squealGain.gain.value = level;
  squealGain.connect(master);

  const wobble = ctx.createOscillator();
  const wobbleDepth = ctx.createGain();
  wobble.frequency.value = settings.squeal.wobbleRate * (0.6 + random() * 0.8);
  wobbleDepth.gain.value = level * settings.squeal.wobble;
  wobble.connect(wobbleDepth).connect(squealGain.gain);
  wobble.start();

  const drifts = [];
  const tones = radio.band.tones.map((freq, index) => {
    const osc = ctx.createOscillator();
    osc.type = radio.profile.wave || (index === 0 ? "sine" : "triangle");
    osc.frequency.value = freq * (0.99 + random() * 0.02);
    osc.connect(squealGain);
    osc.start();

    if (index > 0) {
      const drift = ctx.createOscillator();
      const driftGain = ctx.createGain();
      drift.frequency.value = 0.12 + random() * 0.7;
      driftGain.gain.value = settings.squeal.drift * (0.4 + index * 0.4);
      drift.connect(driftGain).connect(osc.frequency);
      drift.start();
      drifts.push(drift);
    }

    return osc;
  });

  let stopped = false;
  let timer = 0;
  function setMix(next) {
    if (stopped) return;
    master.gain.setTargetAtTime(
      settings.volume * (0.4 + 0.6 * strength) * Math.max(0, next),
      ctx.currentTime,
      0.08,
    );
  }

  function scheduleDrop() {
    if (stopped) return;
    const gap = (0.4 + random() * settings.dropGap) * (0.2 + strength);
    timer = window.setTimeout(() => {
      if (stopped) return;
      const at = ctx.currentTime + 0.01;
      const span = (0.05 + random() * settings.dropLength) * deficit;
      gate.gain.cancelScheduledValues(at);
      gate.gain.setValueAtTime(gate.gain.value, at);
      gate.gain.linearRampToValueAtTime(0, at + 0.008);
      gate.gain.setValueAtTime(0, at + span);
      gate.gain.linearRampToValueAtTime(1, at + span + 0.03);
      scheduleDrop();
    }, gap * 1000);
  }

  if (deficit > settings.dropFrom) scheduleDrop();

  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(timer);
    const at = ctx.currentTime;
    master.gain.cancelScheduledValues(at);
    master.gain.setValueAtTime(master.gain.value, at);
    master.gain.linearRampToValueAtTime(0, at + 0.25);
    window.setTimeout(() => {
      for (const node of [source, hiss, chopLfo, wobble, ...drifts, ...tones]) {
        try {
          node.stop();
        } catch {}
      }
      master.disconnect();
    }, 400);
  };

  return { stop, setMix };
}
