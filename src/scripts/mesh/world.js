import { CONFIG } from "./config.js";
import { cellId, idToCell, hash, rand } from "./id.js";
import { pickRadio } from "./radio.js";

const cells = new Map();

export function mastAt(cx, cy) {
  const key = `${cx},${cy}`;
  const cached = cells.get(key);
  if (cached !== undefined) return cached;

  let mast = null;
  if (rand(cx, cy, 1) < CONFIG.density) {
    const spread = CONFIG.cell * CONFIG.jitter;
    const radio = pickRadio(rand(cx, cy, 8), rand(cx, cy, 9));
    mast = {
      id: cellId(cx, cy),
      cx,
      cy,
      tech: radio.label,
      band: radio.band.name,
      radio,
      noise: hash(cx, cy, 10),
      x: cx * CONFIG.cell + (rand(cx, cy, 2) - 0.5) * spread,
      y: cy * CONFIG.cell + (rand(cx, cy, 3) - 0.5) * spread,
      scale: 0.75 + rand(cx, cy, 4) * 0.5,
      phase: rand(cx, cy, 5) * Math.PI * 2,
      seed: rand(cx, cy, 6),
    };
  }

  cells.set(key, mast);
  return mast;
}

export function mastById(id) {
  const cell = idToCell(id);
  return cell ? mastAt(cell.cx, cell.cy) : null;
}

export function mastsInRect(x0, y0, x1, y1, pad = 1) {
  const c = CONFIG.cell;
  const out = [];
  const minX = Math.floor(x0 / c) - pad;
  const maxX = Math.floor(x1 / c) + pad;
  const minY = Math.floor(y0 / c) - pad;
  const maxY = Math.floor(y1 / c) + pad;

  for (let cy = minY; cy <= maxY; cy++) {
    for (let cx = minX; cx <= maxX; cx++) {
      const mast = mastAt(cx, cy);
      if (mast) out.push(mast);
    }
  }
  return out;
}

export function neighbours(mast) {
  const reach = Math.ceil(CONFIG.link.range / CONFIG.cell);
  const found = [];

  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      if (dx === 0 && dy === 0) continue;
      const other = mastAt(mast.cx + dx, mast.cy + dy);
      if (!other) continue;
      const dist = Math.hypot(other.x - mast.x, other.y - mast.y);
      if (dist <= CONFIG.link.range) found.push({ mast: other, dist });
    }
  }

  found.sort((a, b) => a.dist - b.dist);
  return found.slice(0, CONFIG.link.perMast).map((entry) => entry.mast);
}

const strengths = new Map();

export function signalOf(mast) {
  const cached = strengths.get(mast.id);
  if (cached !== undefined) return cached;

  const { linkWeight, floor } = CONFIG.reception;
  const base = 0.2 + 0.8 * rand(mast.cx, mast.cy, 7);
  const link = neighbours(mast).length / CONFIG.link.perMast;
  const value = Math.min(
    1,
    Math.max(floor, base * (1 - linkWeight + linkWeight * link)),
  );

  strengths.set(mast.id, value);
  return value;
}

export function nearestMast(x, y, maxDist) {
  const candidates = mastsInRect(x - maxDist, y - maxDist, x + maxDist, y + maxDist);
  let best = null;
  let bestDist = maxDist;

  for (const mast of candidates) {
    const dist = Math.hypot(mast.x - x, mast.y - y);
    if (dist <= bestDist) {
      best = mast;
      bestDist = dist;
    }
  }
  return best;
}
