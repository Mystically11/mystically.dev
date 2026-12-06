export function initAudio({
  src,
  title = "",
  nowPlayingEl,
  labelEl,
  toggleEl,
  volume = 0.45,
}) {
  const audio = new Audio(src);
  audio.loop = true;
  audio.volume = volume;
  audio.preload = "auto";

  let started = false;

  function reflect() {
    if (labelEl) labelEl.textContent = title;
    if (toggleEl) {
      toggleEl.textContent = audio.muted ? "unmute" : "mute";
      toggleEl.setAttribute("aria-pressed", String(audio.muted));
    }
    if (nowPlayingEl) nowPlayingEl.hidden = !started;
  }

  function start() {
    if (started) return;
    started = true;
    reflect();
    audio.play().catch(() => {
      started = false;
      reflect();
    });
  }

  function kick(e) {
    if (toggleEl && (e.target === toggleEl || toggleEl.contains(e.target)))
      return;
    removeKick();
    start();
  }
  function removeKick() {
    window.removeEventListener("pointerdown", kick);
    window.removeEventListener("keydown", kick);
  }
  window.addEventListener("pointerdown", kick);
  window.addEventListener("keydown", kick);

  document.addEventListener(
    "astro:before-swap",
    () => {
      removeKick();
      audio.pause();
    },
    { once: true },
  );

  toggleEl?.addEventListener("click", () => {
    audio.muted = !audio.muted;
    reflect();
  });

  reflect();
  return { audio };
}
