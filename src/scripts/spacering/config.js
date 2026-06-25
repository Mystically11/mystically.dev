export const CONFIG = {
  endpoint: "https://ring.0x650.com/get_members",

  avatar: {
    proxy: true,
    size: 200,
  },

  ring: {
    radius: 8,
    tilt: 0.35,
    nodeSize: 0.9,
    spin: 0.04,
    spacing: 1.8,
    nodeLift: 0.15,
  },

  camera: {
    distance: 18,
    fov: 50,
  },

  bloom: {
    strength: 0.3,
    radius: 0.1,
    threshold: 0.6,
  },

  stars: {
    count: 1800,
    spread: 120,
  },

  clock: {
    radius: 8.5,
    opacity: 0.5,
    thickness: 0.1,
  },

  focus: {
    distance: 6,
    scale: 2.6,
    duration: 0.9,
  },
};
