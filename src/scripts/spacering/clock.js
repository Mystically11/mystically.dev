import * as THREE from "three";
import { CONFIG } from "./config.js";

export function buildClock() {
  const R = CONFIG.clock.radius;
  const base = CONFIG.clock.opacity;
  const group = new THREE.Group();

  const N = new THREE.Vector3(
    0,
    Math.cos(CONFIG.ring.tilt),
    Math.sin(CONFIG.ring.tilt),
  );
  const _camDir = new THREE.Vector3();
  const _up12 = new THREE.Vector3();
  const _x = new THREE.Vector3();
  const _z = new THREE.Vector3();
  const _basis = new THREE.Matrix4();

  const tail = R * 0.12;
  const makeHand = (len, opacity, color, widthMul) => {
    const geo = new THREE.PlaneGeometry(
      CONFIG.clock.thickness * widthMul,
      len + tail,
    );
    geo.translate(0, (len - tail) / 2, 0);
    const hand = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    group.add(hand);
    return hand;
  };
  const hourHand = makeHand(R * 0.5, base * 1.1, 0xe8dcff, 1.6);
  const minuteHand = makeHand(R * 0.74, base, 0xe8dcff, 1.1);
  // const secondHand = makeHand(R * 0.86, base * 1.2, 0xc5a9ff, 0.6);

  hourHand.position.z = 0;
  minuteHand.position.z = 0.02;

  const hub = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.035, 16),
    new THREE.MeshBasicMaterial({
      color: 0xe8dcff,
      transparent: true,
      opacity: base * 1.4,
      depthWrite: false,
    }),
  );
  hub.position.z = 0.04;
  group.add(hub);

  function update(camera) {
    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    // secondHand.rotation.z = -(s / 60) * Math.PI * 2;
    minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
    hourHand.rotation.z = -(h / 12) * Math.PI * 2;

    _camDir.copy(camera.position).normalize();
    const facing = _camDir.dot(N) >= 0 ? 1 : -1;
    _z.copy(N).multiplyScalar(facing);
    _up12.copy(_camDir).addScaledVector(N, -_camDir.dot(N));
    if (_up12.lengthSq() < 1e-6) _up12.set(1, 0, 0);
    _up12.normalize().multiplyScalar(-1);
    _x.crossVectors(_up12, _z).normalize();
    _basis.makeBasis(_x, _up12, _z);
    group.quaternion.setFromRotationMatrix(_basis);
  }

  return { group, update };
}
