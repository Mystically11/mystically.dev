let context = null;

export function audioContext() {
  if (!context) {
    context = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (context.state === "suspended") {
    context.resume().catch(() => {});
  }
  return context;
}

export function unlockAudio() {
  const ctx = audioContext();
  if (ctx.state === "running") return ctx;

  ctx.resume().then(
    () => {},
    () => {
      if (ctx.state !== "running") {
        console.warn(
          `mesh: audio context stuck at ${ctx.state}, click anywhere on the page first`,
        );
      }
    },
  );
  return ctx;
}
