import { CONFIG } from "./config.js";
import { mastsInRect, neighbours } from "./world.js";

function rgbOf(hex) {
  const value = parseInt(hex.replace("#", ""), 16);
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

export function createRenderer(canvas, camera) {
  const ctx = canvas.getContext("2d");
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { w, h } = camera.size();
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function drawGrid(view) {
    const zoom = camera.state.zoom;
    let step = CONFIG.cell;
    while (step * zoom < 40) step *= 2;

    ctx.strokeStyle = CONFIG.colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor(view.x0 / step) * step; x <= view.x1; x += step) {
      const p = camera.toScreen(x, view.y0);
      ctx.moveTo(Math.round(p.x) + 0.5, 0);
      ctx.lineTo(Math.round(p.x) + 0.5, canvas.height / dpr);
    }
    for (let y = Math.floor(view.y0 / step) * step; y <= view.y1; y += step) {
      const p = camera.toScreen(view.x0, y);
      ctx.moveTo(0, Math.round(p.y) + 0.5);
      ctx.lineTo(canvas.width / dpr, Math.round(p.y) + 0.5);
    }
    ctx.stroke();
  }

  function drawLinks(masts, state) {
    const drawn = new Set();
    ctx.lineWidth = 1;

    for (const mast of masts) {
      for (const other of neighbours(mast)) {
        const key = mast.id < other.id ? `${mast.id}|${other.id}` : `${other.id}|${mast.id}`;
        if (drawn.has(key)) continue;
        drawn.add(key);

        const live = state.live.has(mast.id) || state.live.has(other.id);
        const a = camera.toScreen(mast.x, mast.y);
        const b = camera.toScreen(other.x, other.y);
        ctx.strokeStyle = live ? CONFIG.colors.linkLive : CONFIG.colors.link;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  function drawMast(mast, state) {
    const p = camera.toScreen(mast.x, mast.y);
    const s = Math.max(7, CONFIG.mast.size * camera.state.zoom * mast.scale);
    const half = s * 0.26;
    const top = p.y - s;
    const live = state.live.get(mast.id);
    const hovered = state.hoverId === mast.id;

    if (live) {
      const age = state.time - live.start;
      for (let i = 0; i < CONFIG.signal.rings; i++) {
        const phase = age / CONFIG.signal.duration - i / CONFIG.signal.rings;
        if (phase <= 0) continue;
        const t = live.sustained ? phase % 1 : phase;
        if (t >= 1) continue;
        ctx.strokeStyle = `rgba(${rgbOf(CONFIG.colors.mastLive)}, ${(1 - t) * 0.45})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, top, t * CONFIG.signal.speed * camera.state.zoom, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = live
      ? CONFIG.colors.mastLive
      : hovered
        ? CONFIG.colors.mastHover
        : CONFIG.colors.mast;
    ctx.lineWidth = hovered || live ? 1.6 : 1.1;

    ctx.beginPath();
    ctx.moveTo(p.x - half, p.y);
    ctx.lineTo(p.x - half * 0.25, top);
    ctx.moveTo(p.x + half, p.y);
    ctx.lineTo(p.x + half * 0.25, top);

    const rungs = 4;
    for (let i = 1; i <= rungs; i++) {
      const t0 = (i - 1) / rungs;
      const t1 = i / rungs;
      const y0 = p.y - s * t0;
      const y1 = p.y - s * t1;
      const w0 = half * (1 - t0 * 0.75);
      const w1 = half * (1 - t1 * 0.75);
      ctx.moveTo(p.x - w0, y0);
      ctx.lineTo(p.x + w1, y1);
      ctx.moveTo(p.x + w0, y0);
      ctx.lineTo(p.x - w1, y1);
    }

    ctx.moveTo(p.x - half * 0.7, top + s * 0.08);
    ctx.lineTo(p.x + half * 0.7, top + s * 0.08);
    ctx.moveTo(p.x, top);
    ctx.lineTo(p.x, top - s * 0.18);
    ctx.stroke();

    const blink = 0.55 + 0.45 * Math.sin(state.time * 2 + mast.phase);
    ctx.fillStyle = live
      ? CONFIG.colors.mastLive
      : `rgba(197, 169, 255, ${hovered ? 1 : blink * 0.8})`;
    ctx.beginPath();
    ctx.arc(p.x, top - s * 0.18, Math.max(1.2, s * 0.05), 0, Math.PI * 2);
    ctx.fill();

    if (camera.state.zoom >= CONFIG.mast.labelZoom || hovered) {
      ctx.fillStyle = hovered ? CONFIG.colors.mastHover : CONFIG.colors.label;
      ctx.font = `${Math.max(9, Math.min(13, s * 0.34))}px "Google Sans Flex", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(mast.id, p.x, p.y + 5);
    }
  }

  function render(state) {
    const { w, h } = camera.size();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      resize();
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = CONFIG.colors.background;
    ctx.fillRect(0, 0, w, h);

    const view = camera.view();
    const masts = mastsInRect(view.x0, view.y0, view.x1, view.y1);

    drawGrid(view);
    drawLinks(masts, state);
    for (const mast of masts) drawMast(mast, state);
  }

  resize();
  return { render, resize };
}
