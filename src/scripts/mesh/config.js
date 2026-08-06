export const CONFIG = {
  cell: 150,
  jitter: 0.6,
  density: 0.62,

  link: {
    range: 260,
    perMast: 3,
  },

  mast: {
    size: 26,
    labelZoom: 0.85,
    hitRadius: 24,
  },

  zoom: {
    min: 0.2,
    max: 4,
    wheel: 0.0015,
    start: 1,
  },

  signal: {
    duration: 2.4,
    rings: 3,
    speed: 90,
  },

  reception: {
    linkWeight: 0.45,
    floor: 0,
    bars: 5,
    dbmMin: -113,
    dbmMax: -51,
    drift: 0.07,
    tick: 700,
  },

  lock: {
    chance: 0.45,
    duration: 2.2,
    floor: 0.12,
    bleed: 1.8,
    jitter: 0.28,
    steps: 14,
  },

  carrier: {
    volume: 0.32,
    bandQ: 0.5,
    chopRate: 5.4,
    chopDepth: 3.5,
    bleed: 1.75,
    noise: 0.14,
    qNarrow: 2.5,
    dropFrom: 0.3,
    dropLength: 0.4,
    dropGap: 5,
    squeal: {
      level: 0.15,
      wobble: 0.05,
      wobbleRate: 0.1,
      drift: 12,
    },
  },

  audioFx: {
    hiss: 0.09,
    drive: 20,
    lowpass: 1400,
    highpass: 320,
    warble: 0.0022,
    dropoutFrom: 0.12,
    dropoutLength: 0.5,
    burstGap: 6,
    squealChance: 0.3,
    feedback: 0.86,
    delay: 0.16,
  },

  glitch: {
    slices: 25,
    shift: 0.3,
    noise: 0.4,
    chroma: 0.02,
    stallFrom: 0.25,
    stallLength: 0.5,
    stallGap: 7,
  },

  colors: {
    background: "#05070d",
    grid: "rgba(255, 255, 255, 0.16)",
    link: "rgba(120, 160, 255, 0.16)",
    linkLive: "rgba(197, 169, 255, 0.5)",
    mast: "#cb6aff",
    mastHover: "#dddddd",
    mastLive: "#ffffff",
    label: "rgba(197, 169, 255, 0.55)",
  },
};
