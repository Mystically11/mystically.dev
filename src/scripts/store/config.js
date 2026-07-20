export const CONFIG = {
  room: {
    radius: 16,
    height: 9,
    floor: 0x271d24,
    walls: 0x2e2230,
    fog: 0x1a1218,
    fogDensity: 0.028,
  },

  camera: {
    fov: 48,
    distance: 13,
    height: 3.4,
    minDistance: 9.5,
    maxDistance: 15,
    minPolar: 0.7,
    maxPolar: 1.45,
    introHeight: 1.15,
    introReach: 3,
    introDuration: 1.5,
  },

  bloom: {
    strength: 0.5,
    radius: 0.5,
    threshold: 0.35,
  },

  shelf: {
    radius: 7.5,
    arc: Math.PI * 1.15,
    rotation: Math.PI * 0.5,
    pedestalHeight: 1.3,
    pedestalRadius: 0.62,
    itemLift: 0.15,
    itemSize: 0.52,
    spin: 0.5,
    bob: 0.07,
  },

  focus: {
    distance: 3.1,
    height: 0.35,
    duration: 0.8,
    scale: 1.35,
  },

  leaderboard: {
    radius: 10.5,
    angle: -Math.PI * 0.5,
    top: 8,
    plaqueWidth: 4,
    plaqueHeight: 0.62,
    gap: 0.24,
    baseHeight: 1.6,
    color: 0xffcf9a,
  },

  poster: {
    angle: -Math.PI * 1,
    width: 3.6,
    height: 2.7,
    elevation: 3.9,
  },

  motes: {
    count: 260,
    spread: 16,
    rise: 0.22,
  },
};
