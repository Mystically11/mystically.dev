export const FIT = { axis: "x", span: 2.6 };

export const ACCENT = 0xffd700;

export const MATERIALS = [
  {
    color: 0xffd700,
    emissive: 0xffc400,
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.4,
  },
];

export const PARTS = [
  { size: [1.15, 0.6, 0.52], at: [0, 0.86, 0] },
  { size: [0.3, 0.62, 0.36], at: [0.52, 1.24, 0], rot: [0, 0, -0.42] },
  { size: [0.5, 0.28, 0.28], at: [0.83, 1.5, 0], rot: [0, 0, -0.12] },
  { size: [0.18, 0.16, 0.16], at: [1.02, 1.42, 0], rot: [0, 0, -0.12] },
  { size: [0.08, 0.16, 0.07], at: [0.68, 1.68, 0.09], rot: [0, 0, 0.2] },
  { size: [0.08, 0.16, 0.07], at: [0.68, 1.68, -0.09], rot: [0, 0, 0.2] },
  { size: [0.14, 0.78, 0.16], at: [0.38, 0.39, 0.19] },
  { size: [0.14, 0.78, 0.16], at: [0.38, 0.39, -0.19] },
  { size: [0.15, 0.8, 0.17], at: [-0.38, 0.4, 0.19] },
  { size: [0.15, 0.8, 0.17], at: [-0.38, 0.4, -0.19] },
  { size: [0.12, 0.46, 0.12], at: [-0.61, 0.94, 0], rot: [0, 0, -0.1] },
];

export function createNeigh() {
  const clips = [1, 2].map((n) => {
    const audio = new Audio(`/audio/sounds/horse/${n}.mp3`);
    audio.preload = "auto";
    audio.volume = 0.6;
    return audio;
  });

  return () => {
    const clip = clips[Math.floor(Math.random() * clips.length)];
    clip.currentTime = 0;
    clip.play().catch(() => {});
  };
}
