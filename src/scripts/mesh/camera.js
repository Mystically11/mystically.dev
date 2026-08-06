import { CONFIG } from "./config.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createCamera(canvas) {
  const state = { x: 0, y: 0, zoom: CONFIG.zoom.start };
  let flight = null;

  const size = () => ({
    w: canvas.clientWidth || window.innerWidth,
    h: canvas.clientHeight || window.innerHeight,
  });

  function toScreen(wx, wy) {
    const { w, h } = size();
    return {
      x: (wx - state.x) * state.zoom + w / 2,
      y: (wy - state.y) * state.zoom + h / 2,
    };
  }

  function toWorld(sx, sy) {
    const { w, h } = size();
    return {
      x: (sx - w / 2) / state.zoom + state.x,
      y: (sy - h / 2) / state.zoom + state.y,
    };
  }

  function view() {
    const { w, h } = size();
    const halfW = w / 2 / state.zoom;
    const halfH = h / 2 / state.zoom;
    return {
      x0: state.x - halfW,
      y0: state.y - halfH,
      x1: state.x + halfW,
      y1: state.y + halfH,
    };
  }

  function panBy(dx, dy) {
    flight = null;
    state.x -= dx / state.zoom;
    state.y -= dy / state.zoom;
  }

  function zoomAt(factor, sx, sy) {
    flight = null;
    const before = toWorld(sx, sy);
    state.zoom = clamp(state.zoom * factor, CONFIG.zoom.min, CONFIG.zoom.max);
    const after = toWorld(sx, sy);
    state.x += before.x - after.x;
    state.y += before.y - after.y;
  }

  function moveTo(x, y, zoom = state.zoom) {
    flight = null;
    state.x = x;
    state.y = y;
    state.zoom = clamp(zoom, CONFIG.zoom.min, CONFIG.zoom.max);
  }

  function flyTo(x, y, zoom = state.zoom, duration = 0.7) {
    flight = {
      from: { ...state },
      to: { x, y, zoom: clamp(zoom, CONFIG.zoom.min, CONFIG.zoom.max) },
      t: 0,
      duration,
    };
  }

  function update(dt) {
    if (!flight) return;
    flight.t = Math.min(1, flight.t + dt / flight.duration);
    const e = 1 - Math.pow(1 - flight.t, 3);
    state.x = flight.from.x + (flight.to.x - flight.from.x) * e;
    state.y = flight.from.y + (flight.to.y - flight.from.y) * e;
    state.zoom = flight.from.zoom + (flight.to.zoom - flight.from.zoom) * e;
    if (flight.t >= 1) flight = null;
  }

  return { state, size, toScreen, toWorld, view, panBy, zoomAt, moveTo, flyTo, update };
}
