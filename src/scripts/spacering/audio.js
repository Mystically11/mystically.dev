// Background music. Browsers block autoplay-with-sound until a user gesture, so
// we start on the first interaction anywhere (a click/tap/key). Once playing, the
// "now playing" line is revealed with the track title and a mute/unmute button.
export function initAudio({
  src,
  title = "",
  nowPlayingEl, // container revealed while playing
  labelEl, // gets the track title
  toggleEl, // mute / unmute button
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

  toggleEl?.addEventListener("click", () => {
    audio.muted = !audio.muted;
    reflect();
  });

  reflect();
  return { audio };
}
