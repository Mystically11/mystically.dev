import { CONFIG } from "./config.js";
import { createCamera } from "./camera.js";
import { createRenderer } from "./render.js";
import { createInteraction } from "./interaction.js";
import { createBroadcaster } from "./broadcast.js";
import { createPanel } from "./panel.js";
import { mastById, mastAt, nearestMast, signalOf } from "./world.js";
import { registerTransmissions } from "./transmissions.js";
import { playCarrier } from "./carrier.js";
import { TECH } from "./radio.js";
import { startCalibration } from "./calibrate.js";
import { unlockAudio } from "./audio-context.js";

const canvas = document.getElementById("mesh");
const camera = createCamera(canvas);
const renderer = createRenderer(canvas, camera);
const broadcaster = createBroadcaster();

const state = { time: 0, hoverId: null, live: new Map() };
let carrier = null;
let calibration = null;

const panel = createPanel(document.getElementById("panel"), {
  onHide: () => endSustained(),
});

function resolveMast(target) {
  if (!target) return null;
  if (typeof target === "object") return target;
  return mastById(target);
}

function endSustained() {
  for (const [id, live] of state.live) {
    if (live.sustained) state.live.delete(id);
  }
}

function carrierMix(payload, strength) {
  const object = payload && typeof payload === "object";

  if (object && "carrier" in payload) {
    if (typeof payload.carrier === "number") return payload.carrier;
    return payload.carrier ? 1 : 0;
  }

  if (object && (payload.type === "audio" || payload.type === "video")) {
    const deficit = Math.min(1, Math.max(0, 1 - strength));
    return Math.pow(deficit, 1.5) * CONFIG.carrier.bleed;
  }

  return 1;
}

function stopCarrier() {
  if (!carrier) return;
  carrier.handle.stop();
  carrier = null;
}

function stopCalibration() {
  if (!calibration) return;
  calibration();
  calibration = null;
}

function transmit(target) {
  const mast = resolveMast(target);
  if (!mast) return null;

  const payload = broadcaster.resolve(mast);
  const held = panel.show(mast, payload);
  endSustained();
  stopCalibration();
  stopCarrier();
  state.live.set(mast.id, { start: state.time, sustained: held });

  const strength =
    payload && typeof payload === "object" && payload.signal !== undefined
      ? payload.signal
      : signalOf(mast);
  const mix = carrierMix(payload, strength);
  const locking = Math.random() < CONFIG.lock.chance;
  const opening = locking ? Math.max(mix, CONFIG.lock.bleed) : mix;

  if (opening > 0.02) {
    carrier = {
      id: mast.id,
      handle: playCarrier({
        radio: mast.radio,
        seed: mast.noise,
        strength,
        mix: opening,
      }),
    };
  }

  if (locking) {
    const from = strength * CONFIG.lock.floor;
    panel.setStrength(from);
    calibration = startCalibration((progress, done) => {
      panel.setStrength(from + (strength - from) * progress);
      if (carrier) carrier.handle.setMix(opening + (mix - opening) * progress);
      if (done) {
        calibration = null;
        if (mix <= 0.02) stopCarrier();
      }
    });
  }

  return payload;
}

function goTo(target, zoom = 1.6) {
  const mast = resolveMast(target);
  if (!mast) return null;
  camera.flyTo(mast.x, mast.y, zoom);
  return mast;
}

canvas.addEventListener("pointerdown", () => unlockAudio(), { once: true });

createInteraction({
  canvas,
  camera,
  onPick: transmit,
  onHover: (mast) => {
    state.hoverId = mast ? mast.id : null;
  },
});

const mesh = {
  on: (match, payload) => (broadcaster.on(match, payload), mesh),
  fallback: (payload) => (broadcaster.fallback(payload), mesh),
  renderer: (type, fn) => (panel.register(type, fn), mesh),
  transmit,
  goTo,
  close: () => panel.hide(),
  at: (cx, cy) => mastAt(cx, cy),
  near: (x, y, radius = CONFIG.cell) => nearestMast(x, y, radius),
  get: (id) => mastById(id),
  signal: (target) => {
    const mast = resolveMast(target);
    return mast ? signalOf(mast) : null;
  },
  camera,
  config: CONFIG,
  tech: TECH,
};

registerTransmissions(mesh);
window.mesh = mesh;

const fromHash = mastById(location.hash.replace("#", ""));
if (fromHash) camera.moveTo(fromHash.x, fromHash.y, 1.6);

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") panel.hide();
});
window.addEventListener("resize", () => renderer.resize());

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  for (const [id, live] of state.live) {
    if (live.sustained) continue;
    if (state.time - live.start > CONFIG.signal.duration) state.live.delete(id);
  }

  if (carrier && !state.live.has(carrier.id)) {
    stopCalibration();
    stopCarrier();
  }

  camera.update(dt);
  renderer.render(state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
