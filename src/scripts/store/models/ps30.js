export const FIT = { axis: "y", span: 3 };

export const ACCENT = 0xfefefe;

export const MATERIALS = [
  { color: 0xfefefe, roughness: 1, metalness: 0 },
  {
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.6,
    roughness: 1,
    metalness: 0.1,
  },
  { color: 0xffffff, roughness: 0.6, metalness: 0.25 },
  { color: 0xffffff, roughness: 0.72, metalness: 0.15 },
  { color: 0x555555, roughness: 0.4, metalness: 0.05 },
];

export const PARTS = [
  { size: [0.52, 0.8, 0.13], at: [0, 0.72, 0] },
  { size: [0.44, 0.65, 0.02], at: [0, 0.77, 0.06], material: 1 },
  {
    size: [0.27, 0.52, 0.24],
    at: [0, 0.3026, -0.0886],
    rot: [0.14, 0, 0],
    material: 3,
  },
  {
    size: [0.15, 0.08, 0.05],
    at: [0, 0.38, 0.042],
    material: 4,
  },
  {
    size: [0.27, 0.3063, 0.06],
    at: [0, 0.1796, 0.01],
    rot: [0.14, 0, 0],
    material: 3,
  },
];
