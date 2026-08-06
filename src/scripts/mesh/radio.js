export const TECH = {
  gsm: {
    label: "GSM",
    frame: 0.004615,
    slots: 8,
    minActive: 1,
    maxActive: 3,
    idleEvery: 26,
    idleLevel: 0.12,
    noise: 0.55,
    tone: 20,
    chop: [7.5, 9],
    wave: "sawtooth",
    bands: [
      { name: "GSM900", centre: 1050, tones: [1480, 1580, 1611, 2374, 3160] },
      { name: "GSM1800", centre: 1450, tones: [2050, 2094, 3078, 4100] },
    ],
  },

  lte: {
    label: "LTE",
    frame: 0.01,
    slots: 10,
    minActive: 3,
    maxActive: 7,
    idleEvery: 1,
    idleLevel: 0.4,
    noise: 0.4,
    tone: 3380,
    chop: [4.5, 7],
    wave: "triangle",
    bands: [
      { name: "B20 800", centre: 720, tones: [1180, 1206] },
      { name: "B3 1800", centre: 1180, tones: [1720, 1752] },
      { name: "B7 2600", centre: 1650, tones: [2400, 2438] },
    ],
  },

  nr: {
    label: "NR",
    frame: 0.01,
    slots: 20,
    minActive: 4,
    maxActive: 12,
    idleEvery: 1,
    idleLevel: 0.55,
    noise: 0.3,
    tone: 4450,
    chop: [9, 14],
    wave: "sine",
    bands: [
      { name: "n28 700", centre: 900, tones: [1350, 1379], slots: 20 },
      { name: "n78 3500", centre: 2200, tones: [3050, 3097], slots: 40 },
      { name: "n258 26G", centre: 2900, tones: [3800, 3862], slots: 80 },
    ],
  },
};

const ORDER = [
  ["gsm", 0.26],
  ["lte", 0.48],
  ["nr", 0.26],
];

export function pickRadio(a, b) {
  let roll = a;
  let key = "lte";
  for (const [name, weight] of ORDER) {
    if (roll < weight) {
      key = name;
      break;
    }
    roll -= weight;
  }

  const profile = TECH[key];
  const band =
    profile.bands[Math.floor(b * profile.bands.length) % profile.bands.length];
  return {
    key,
    label: profile.label,
    profile,
    band,
    slots: band.slots || profile.slots,
  };
}
