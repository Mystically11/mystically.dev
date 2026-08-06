import { CONFIG } from "./config.js";

export function startCalibration(apply) {
  const { duration, steps, jitter } = CONFIG.lock;
  const started = performance.now();
  let timer = 0;
  let stopped = false;

  function tick() {
    if (stopped) return;
    const t = Math.min(1, (performance.now() - started) / (duration * 1000));
    const eased = t * t * (3 - 2 * t);
    const wobble = (Math.random() - 0.5) * jitter * (1 - eased);
    const progress = Math.min(1, Math.max(0, eased + wobble));

    apply(t >= 1 ? 1 : progress, t >= 1);
    if (t >= 1) return;
    timer = window.setTimeout(tick, 1000 / steps);
  }

  tick();

  return () => {
    stopped = true;
    window.clearTimeout(timer);
  };
}
