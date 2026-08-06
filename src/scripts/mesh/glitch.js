import { CONFIG } from "./config.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function buildNoise(size) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  return tile;
}

export function attachSignal(video, canvas, initialStrength, onCut) {
  const g = CONFIG.glitch;
  let strength = clamp(initialStrength, 0, 1);
  let amount = 1 - strength;
  const ctx = canvas.getContext("2d", { alpha: false });
  const buffer = document.createElement("canvas");
  const bufferCtx = buffer.getContext("2d");
  const noise = buildNoise(112);
  const noiseCtx = noise.getContext("2d");

  let raf = 0;
  let stopped = false;
  let stallUntil = 0;
  let nextStall = performance.now() + g.stallGap * 1000 * strength;
  let noiseAt = 0;

  function fitTo(w, h) {
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    buffer.width = w;
    buffer.height = h;
  }

  function refreshNoise() {
    const img = noiseCtx.createImageData(noise.width, noise.height);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
    noiseCtx.putImageData(img, 0, 0);
  }

  function drawFrame(w, h) {
    const shift = w * g.chroma * amount;
    if (shift < 0.5) {
      ctx.drawImage(video, 0, 0, w, h);
      return;
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    for (const [colour, dx] of [
      ["#00ff00", 0],
      ["#ff0000", -shift],
      ["#0000ff", shift],
    ]) {
      bufferCtx.globalCompositeOperation = "source-over";
      bufferCtx.drawImage(video, 0, 0, w, h);
      bufferCtx.globalCompositeOperation = "multiply";
      bufferCtx.fillStyle = colour;
      bufferCtx.fillRect(0, 0, w, h);
      ctx.drawImage(buffer, dx, 0);
    }

    ctx.globalCompositeOperation = "source-over";
  }

  function tear(w, h) {
    const count = Math.round(g.slices * amount * Math.random());
    for (let i = 0; i < count; i++) {
      const sy = Math.random() * h;
      const sh = 3 + Math.random() * h * 0.14;
      const dx = (Math.random() - 0.5) * w * g.shift * amount;
      ctx.drawImage(canvas, 0, sy, w, sh, dx, sy, w, sh);
    }
  }

  function snow(w, h, extra) {
    const alpha = clamp(
      (amount * g.noise + extra) * (0.4 + Math.random() * 0.6),
      0,
      1,
    );
    if (alpha < 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(noise, Math.random() * 20, Math.random() * 20, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function stalling(now) {
    if (amount < g.stallFrom) return false;
    if (stallUntil) {
      if (now < stallUntil) return true;
      stallUntil = 0;
      nextStall =
        now + (1000 + Math.random() * g.stallGap * 1000) * strength + 400;
      return false;
    }
    if (now >= nextStall) {
      const length = (0.15 + Math.random() * g.stallLength) * amount;
      stallUntil = now + length * 1000;
      onCut?.(length);
      return true;
    }
    return false;
  }

  function loop(now) {
    if (stopped) return;
    raf = requestAnimationFrame(loop);

    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;
    fitTo(w, h);

    if (now - noiseAt > 60) {
      refreshNoise();
      noiseAt = now;
    }

    const frozen = stalling(now);
    if (!frozen) drawFrame(w, h);
    if (amount > 0.02) tear(w, h);
    snow(w, h, frozen ? 0.35 : 0);
  }

  refreshNoise();
  raf = requestAnimationFrame(loop);

  function setStrength(next) {
    strength = clamp(next, 0, 1);
    amount = 1 - strength;
    if (amount < g.stallFrom && stallUntil) {
      stallUntil = 0;
    }
  }

  function stop() {
    stopped = true;
    cancelAnimationFrame(raf);
  }

  return { stop, setStrength };
}
