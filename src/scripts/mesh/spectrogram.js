const RAMP = [
  [0, [5, 7, 13]],
  [0.3, [46, 20, 74]],
  [0.55, [123, 45, 168]],
  [0.78, [203, 106, 255]],
  [1, [255, 255, 255]],
];

function ink(value) {
  for (let i = 1; i < RAMP.length; i++) {
    const [stop, colour] = RAMP[i];
    if (value > stop) continue;
    const [prevStop, prevColour] = RAMP[i - 1];
    const t = (value - prevStop) / (stop - prevStop || 1);
    return [
      prevColour[0] + (colour[0] - prevColour[0]) * t,
      prevColour[1] + (colour[1] - prevColour[1]) * t,
      prevColour[2] + (colour[2] - prevColour[2]) * t,
    ];
  }
  return RAMP[RAMP.length - 1][1];
}

export function createSpectrogram(canvas, analyser, { low = 60, high = 14000 } = {}) {
  const ctx = canvas.getContext("2d");
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const nyquist = analyser.context.sampleRate / 2;
  const width = canvas.width;
  const height = canvas.height;
  const logLow = Math.log(low);
  const logHigh = Math.log(high);

  const rows = new Array(height);
  for (let y = 0; y < height; y++) {
    const t = 1 - y / (height - 1);
    const freq = Math.exp(logLow + (logHigh - logLow) * t);
    rows[y] = Math.min(bins.length - 1, Math.round((freq / nyquist) * bins.length));
  }

  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, width, height);

  const column = ctx.createImageData(1, height);
  let raf = 0;
  let stopped = false;

  function frame() {
    if (stopped) return;
    raf = requestAnimationFrame(frame);

    analyser.getByteFrequencyData(bins);
    ctx.drawImage(canvas, -1, 0);

    const data = column.data;
    for (let y = 0; y < height; y++) {
      const [r, g, b] = ink(bins[rows[y]] / 255);
      const i = y * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
    ctx.putImageData(column, width - 1, 0);
  }

  raf = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}
