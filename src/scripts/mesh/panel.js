import { CONFIG } from "./config.js";
import { signalOf } from "./world.js";
import { attachSignal } from "./glitch.js";
import { attachAudioSignal } from "./audiofx.js";
import { createSpectrogram } from "./spectrogram.js";

export function createPanel(root, { onHide } = {}) {
  const idEl = root.querySelector("[data-panel-id]");
  const signalEl = root.querySelector("[data-panel-signal]");
  const dbmEl = root.querySelector("[data-panel-dbm]");
  const bodyEl = root.querySelector("[data-panel-body]");
  const closeEl = root.querySelector("[data-panel-close]");
  const renderers = new Map();
  const cleanups = [];
  const chains = [];
  let audio = null;
  let liveStrength = 1;
  let repaint = () => {};

  function stopMedia() {
    chains.length = 0;
    while (cleanups.length) cleanups.pop()();
    if (audio) {
      audio.pause();
      audio.src = "";
      audio = null;
    }
    for (const el of bodyEl.querySelectorAll("video, audio")) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
  }

  function startReadout(strength) {
    const { bars, dbmMin, dbmMax, drift, tick } = CONFIG.reception;

    signalEl.replaceChildren();
    const marks = [];
    for (let i = 1; i <= bars; i++) {
      const bar = document.createElement("i");
      bar.style.height = `${20 + i * 20}%`;
      signalEl.appendChild(bar);
      marks.push(bar);
    }

    let wander = 0;
    liveStrength = strength;

    function paint() {
      const value = Math.min(1, Math.max(0.02, liveStrength + wander));
      const lit = Math.max(1, Math.ceil(value * bars));
      marks.forEach((bar, i) => {
        bar.className = i < lit ? "" : "off";
      });
      signalEl.dataset.level = lit;
      signalEl.title = `signal ${lit}/${bars}`;
      dbmEl.textContent = `${Math.round(dbmMin + value * (dbmMax - dbmMin))} dBm`;
    }

    paint();
    repaint = paint;
    const timer = window.setInterval(() => {
      wander = Math.min(
        drift,
        Math.max(-drift, wander * 0.8 + (Math.random() - 0.5) * drift),
      );
      paint();
    }, tick);

    cleanups.push(() => window.clearInterval(timer));
  }

  function resolveSrc(src) {
    return /^([a-z]+:|\/)/i.test(src) ? src : `/${src}`;
  }

  function joinAt(media, start = "random", mast) {
    media.addEventListener(
      "loadedmetadata",
      () => {
        const span = media.duration;
        if (!Number.isFinite(span) || span <= 0) return;

        const clock = Date.now() / 1000;
        let at = 0;

        if (start === "begin" || start === 0) {
          return;
        } else if (start === "random") {
          const phase = mast ? (mast.noise % 65536) / 65536 : Math.random();
          at = (clock + phase * span) % span;
        } else if (start === "live") {
          at = clock % span;
        } else if (typeof start === "number") {
          at = Math.min(Math.max(start, 0), span - 0.1);
        }

        if (at > 0) media.currentTime = at;
      },
      { once: true },
    );
  }

  function normalise(payload) {
    if (payload === null || payload === undefined || payload === false)
      return null;
    if (typeof payload === "string") return { type: "text", text: payload };
    if (payload instanceof Node) return { type: "node", node: payload };
    return payload;
  }

  function register(type, fn) {
    renderers.set(type, fn);
    return api;
  }

  function hide() {
    stopMedia();
    bodyEl.replaceChildren();
    root.hidden = true;
    if (onHide) onHide();
  }

  function show(mast, rawPayload) {
    const payload = normalise(rawPayload);
    if (!payload || payload.type === "none") {
      hide();
      return false;
    }

    const renderer = renderers.get(payload.type);
    if (!renderer) {
      console.warn(`mesh: no renderer for payload type "${payload.type}"`);
      return false;
    }

    stopMedia();
    bodyEl.replaceChildren();
    idEl.textContent = payload.label || mast.id;
    const strength = payload.signal ?? signalOf(mast);
    startReadout(strength);
    root.hidden = false;
    renderer(payload, { mast, body: bodyEl, panel: api, strength, cleanups });
    return true;
  }

  const api = {
    show,
    hide,
    register,
    signalOf,
    setStrength(value) {
      liveStrength = Math.min(1, Math.max(0, value));
      repaint();
      for (const chain of chains) chain.setStrength(liveStrength);
    },
    get audio() {
      return audio;
    },
  };

  register("text", (payload, { body }) => {
    if (payload.title) {
      const h = document.createElement("h2");
      h.textContent = payload.title;
      body.appendChild(h);
    }
    const p = document.createElement("p");
    p.textContent = payload.text ?? "";
    body.appendChild(p);
  });

  register("image", (payload, { body }) => {
    const img = document.createElement("img");
    img.src = resolveSrc(payload.src);
    img.alt = payload.alt || "";
    img.loading = "lazy";
    body.appendChild(img);
    if (payload.caption) {
      const cap = document.createElement("p");
      cap.className = "caption";
      cap.textContent = payload.caption;
      body.appendChild(cap);
    }
  });

  register("audio", (payload, { body, mast, strength, cleanups }) => {
    if (payload.title) {
      const p = document.createElement("p");
      p.textContent = payload.title;
      body.appendChild(p);
    }
    audio = new Audio(resolveSrc(payload.src));
    audio.crossOrigin = "anonymous";
    audio.loop = payload.loop ?? true;
    audio.volume = payload.volume ?? 1;
    joinAt(audio, payload.start, mast);
    const fx = attachAudioSignal(audio, strength);
    cleanups.push(fx.stop);
    chains.push(fx);
    audio.play().catch(() => {});

    if (fx.analyser && payload.spectrogram !== false) {
      const scope = document.createElement("canvas");
      scope.className = "scope";
      scope.width = 340;
      scope.height = 120;
      body.appendChild(scope);
      cleanups.push(createSpectrogram(scope, fx.analyser));
    }
  });

  register("video", (payload, { body, mast, strength, cleanups }) => {
    const wrap = document.createElement("div");
    wrap.className = "feed";

    const video = document.createElement("video");
    video.src = resolveSrc(payload.src);
    video.loop = payload.loop ?? true;
    video.muted = Boolean(payload.muted);
    video.playsInline = true;
    video.controls = false;
    video.disablePictureInPicture = true;

    joinAt(video, payload.start, mast);

    const screen = document.createElement("canvas");
    wrap.append(video, screen);
    body.appendChild(wrap);

    let audio = null;
    if (!video.muted) {
      audio = attachAudioSignal(video, strength);
      cleanups.push(audio.stop);
      chains.push(audio);
    }
    video.play().catch(() => {});
    const view = attachSignal(video, screen, strength, (length) =>
      audio?.cut(length),
    );
    cleanups.push(view.stop);
    chains.push(view);

    if (payload.caption) {
      const cap = document.createElement("p");
      cap.className = "caption";
      cap.textContent = payload.caption;
      body.appendChild(cap);
    }
  });

  register("html", (payload, { body }) => {
    body.innerHTML = payload.html;
  });

  register("node", (payload, { body }) => {
    body.appendChild(payload.node);
  });

  closeEl.addEventListener("click", hide);
  hide();
  return api;
}
