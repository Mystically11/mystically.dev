import { CONFIG } from "./config.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

import { audioContext } from "./audio-context.js";

function shape(x, k) {
  return ((1 + k) * x) / (1 + k * Math.abs(x));
}

function driveCurve(k) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = shape(x, k);
  }
  return curve;
}

function makeupFor(k) {
  const n = 2048;
  let dry = 0;
  let wet = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.sin((Math.PI * 2 * i) / n) * 0.2;
    const y = shape(x, k);
    dry += x * x;
    wet += y * y;
  }
  return wet > 0 ? Math.sqrt(dry / wet) : 1;
}

function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function attachAudioSignal(media, initialStrength) {
  let strength = initialStrength;
  const fx = CONFIG.audioFx;
  let amount = clamp(1 - strength, 0, 1);
  const ctx = audioContext();
  const now = ctx.currentTime;

  let source;
  try {
    source = ctx.createMediaElementSource(media);
  } catch (err) {
    console.warn("mesh: audio already routed", err);
    return {
      stop: () => {},
      analyser: null,
      setStrength: () => {},
      cut: () => {},
    };
  }

  const drive = amount * fx.drive;
  const shaper = ctx.createWaveShaper();
  shaper.curve = driveCurve(drive);

  const makeup = ctx.createGain();
  makeup.gain.value = makeupFor(drive);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = fx.lowpass + Math.pow(1 - amount, 2) * 18000;

  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = 40 + amount * fx.highpass;

  const warbleDelay = ctx.createDelay(0.05);
  warbleDelay.delayTime.value = 0.004;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.4 + Math.random() * 2.5;
  lfoGain.gain.value = fx.warble * amount;
  lfo.connect(lfoGain).connect(warbleDelay.delayTime);
  lfo.start();

  const gate = ctx.createGain();
  const out = ctx.createGain();

  const delay = ctx.createDelay(1);
  delay.delayTime.value = fx.delay;
  const howl = ctx.createBiquadFilter();
  howl.type = "bandpass";
  howl.frequency.value = 900;
  howl.Q.value = 14;
  const feedback = ctx.createGain();
  feedback.gain.value = 0;

  gate.connect(delay);
  delay.connect(howl).connect(feedback).connect(delay);
  feedback.connect(out);

  const hiss = ctx.createBufferSource();
  hiss.buffer = noiseBuffer(ctx);
  hiss.loop = true;
  const hissBand = ctx.createBiquadFilter();
  hissBand.type = "bandpass";
  hissBand.frequency.value = 2600;
  hissBand.Q.value = 0.6;
  const hissGain = ctx.createGain();
  hissGain.gain.value = amount * fx.hiss;
  hiss.connect(hissBand).connect(hissGain).connect(out);
  hiss.start();

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 3;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.25;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.6;

  source
    .connect(shaper)
    .connect(makeup)
    .connect(highpass)
    .connect(lowpass)
    .connect(warbleDelay)
    .connect(gate)
    .connect(out);
  out.connect(limiter).connect(analyser).connect(ctx.destination);

  gate.gain.setValueAtTime(1, now);

  let timer = 0;
  let stopped = false;

  function dropout(at, length) {
    gate.gain.setValueAtTime(gate.gain.value, at);
    gate.gain.linearRampToValueAtTime(0, at + 0.012);
    gate.gain.setValueAtTime(0, at + length);
    gate.gain.linearRampToValueAtTime(1, at + length + 0.05);
  }

  function cut(length) {
    if (stopped) return;
    gate.gain.cancelScheduledValues(ctx.currentTime);
    dropout(ctx.currentTime + 0.01, Math.max(length, 0.03));
  }

  function stutter(at) {
    let cursor = at;
    const hits = 2 + Math.floor(Math.random() * 5);
    for (let i = 0; i < hits; i++) {
      const gap = 0.02 + Math.random() * 0.07;
      dropout(cursor, gap);
      cursor += gap * 2;
    }
  }

  function squeal(at) {
    const length = 0.3 + Math.random() * 0.9 * amount;
    howl.frequency.cancelScheduledValues(at);
    howl.frequency.setValueAtTime(400 + Math.random() * 2400, at);
    howl.frequency.linearRampToValueAtTime(300 + Math.random() * 3000, at + length);
    feedback.gain.cancelScheduledValues(at);
    feedback.gain.setValueAtTime(0, at);
    feedback.gain.linearRampToValueAtTime(fx.feedback * amount, at + length * 0.6);
    feedback.gain.linearRampToValueAtTime(0, at + length + 0.25);
  }

  function schedule() {
    if (stopped) return;
    const gap = (0.35 + Math.random() * fx.burstGap) * (0.25 + strength);
    timer = window.setTimeout(() => {
      if (stopped) return;
      const at = ctx.currentTime + 0.02;
      const roll = Math.random();
      if (roll < fx.squealChance * amount) squeal(at);
      else if (roll < 0.6) stutter(at);
      else dropout(at, (0.06 + Math.random() * fx.dropoutLength) * amount);
      schedule();
    }, gap * 1000);
  }

  if (amount > fx.dropoutFrom) schedule();

  function setStrength(next) {
    strength = clamp(next, 0, 1);
    amount = 1 - strength;
    const at = ctx.currentTime;
    const ease = 0.08;
    const level = amount * fx.drive;

    shaper.curve = driveCurve(level);
    makeup.gain.setTargetAtTime(makeupFor(level), at, ease);
    lowpass.frequency.setTargetAtTime(
      fx.lowpass + Math.pow(1 - amount, 2) * 18000,
      at,
      ease,
    );
    highpass.frequency.setTargetAtTime(40 + amount * fx.highpass, at, ease);
    lfoGain.gain.setTargetAtTime(fx.warble * amount, at, ease);
    hissGain.gain.setTargetAtTime(amount * fx.hiss, at, ease);
  }

  const stop = () => {
    stopped = true;
    window.clearTimeout(timer);
    try {
      lfo.stop();
      hiss.stop();
    } catch {}
    for (const node of [source, shaper, makeup, highpass, lowpass, warbleDelay, gate, delay, howl, feedback, hissGain, out, limiter, analyser]) {
      node.disconnect();
    }
  };

  return { stop, analyser, setStrength, cut };
}
