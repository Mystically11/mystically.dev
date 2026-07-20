export const FIT = { axis: "x", span: 3 };

export const ACCENT = 0xffb6c8;

export const MATERIALS = [
  { color: 0xf6e3d5, roughness: 0.28, metalness: 0.22 },
  {
    color: 0xffb6c8,
    emissive: 0xff9ab4,
    emissiveIntensity: 0.7,
    roughness: 0.1,
    metalness: 0.35,
  },
  { color: 0xe6cdbc, roughness: 0.35, metalness: 0.18 },
];

const TOES = [
  { x: -0.56, y: 1.08, rot: -0.28 },
  { x: -0.19, y: 1.24, rot: -0.09 },
  { x: 0.19, y: 1.24, rot: 0.09 },
  { x: 0.56, y: 1.08, rot: 0.28 },
];

function paw(dx, flip) {
  const parts = [
    { size: [1.3, 0.76, 0.42], at: [dx, 0.62, 0] },
    { size: [0.78, 0.48, 0.09], at: [dx, 0.58, 0.23], material: 1 },
    { size: [0.7, 0.34, 0.34], at: [dx, 0.16, -0.01], material: 2 },
  ];

  for (const toe of TOES) {
    const x = dx + flip * toe.x;
    parts.push({
      size: [0.4, 0.48, 0.42],
      at: [x, toe.y, 0],
      rot: [0, 0, flip * toe.rot],
    });
    parts.push({
      size: [0.26, 0.28, 0.09],
      at: [x, toe.y - 0.02, 0.22],
      rot: [0, 0, flip * toe.rot],
      material: 1,
    });
  }

  return parts;
}

export const PARTS = [...paw(-1.02, -1), ...paw(1.02, 1)];
