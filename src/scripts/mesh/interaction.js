import { CONFIG } from "./config.js";
import { nearestMast } from "./world.js";

export function createInteraction({ canvas, camera, onPick, onHover }) {
  const pointers = new Map();
  let dragged = 0;
  let pinch = null;

  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const world = camera.toWorld(clientX - rect.left, clientY - rect.top);
    return nearestMast(world.x, world.y, CONFIG.mast.hitRadius / camera.state.zoom);
  }

  function centreOf(list) {
    const sum = list.reduce(
      (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
      { x: 0, y: 0 },
    );
    return { x: sum.x / list.length, y: sum.y / list.length };
  }

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged = 0;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), centre: centreOf([a, b]) };
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);

    if (!prev) {
      const mast = pickAt(e.clientX, e.clientY);
      canvas.style.cursor = mast ? "pointer" : "grab";
      onHover(mast);
      return;
    }

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged += Math.hypot(dx, dy);

    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const centre = centreOf([a, b]);
      const rect = canvas.getBoundingClientRect();
      if (pinch.dist > 0) {
        camera.zoomAt(dist / pinch.dist, centre.x - rect.left, centre.y - rect.top);
      }
      camera.panBy(centre.x - pinch.centre.x, centre.y - pinch.centre.y);
      pinch = { dist, centre };
      return;
    }

    if (pointers.size === 1) {
      canvas.style.cursor = "grabbing";
      camera.panBy(dx, dy);
    }
  });

  function release(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;

    if (pointers.size === 0) {
      canvas.style.cursor = "grab";
      if (dragged < 6) {
        const mast = pickAt(e.clientX, e.clientY);
        if (mast) onPick(mast);
      }
    }
  }

  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      camera.zoomAt(
        Math.exp(-e.deltaY * CONFIG.zoom.wheel),
        e.clientX - rect.left,
        e.clientY - rect.top,
      );
    },
    { passive: false },
  );

  canvas.style.cursor = "grab";
  return { pickAt };
}
