import * as THREE from "three";
import { CONFIG } from "./config.js";

export function buildRoom() {
  const group = new THREE.Group();
  const { radius, height, floor, walls } = CONFIG.room;

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 64),
    new THREE.MeshStandardMaterial({
      color: floor,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.42, 48),
    new THREE.MeshStandardMaterial({
      color: 0x4a2b3c,
      roughness: 0.95,
    }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.01;
  rug.receiveShadow = true;
  group.add(rug);

  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 64, 1, true),
    new THREE.MeshStandardMaterial({
      color: walls,
      roughness: 0.9,
      side: THREE.BackSide,
    }),
  );
  wall.position.y = height / 2;
  wall.receiveShadow = true;
  group.add(wall);

  const ceiling = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 64),
    new THREE.MeshStandardMaterial({ color: 0x1d1520, roughness: 1 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  group.add(ceiling);

  group.add(buildPoster(radius));

  group.add(new THREE.HemisphereLight(0xffc9a0, 0x2a1c26, 0.55));

  const hearth = new THREE.PointLight(0xffa257, 22, 26, 2);
  hearth.position.set(0, 3.2, 0);
  hearth.castShadow = true;
  hearth.shadow.mapSize.set(1024, 1024);
  hearth.shadow.bias = -0.0015;
  group.add(hearth);

  const lanterns = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const lantern = new THREE.Group();
    lantern.position.set(
      Math.cos(a) * (radius - 3.4),
      height - 2.6,
      Math.sin(a) * (radius - 3.4),
    );

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffd9a8,
        emissive: 0xffb066,
        emissiveIntensity: 2.4,
      }),
    );
    lantern.add(bulb);

    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 2.4, 6),
      new THREE.MeshBasicMaterial({ color: 0x110c12 }),
    );
    cord.position.y = 1.2;
    lantern.add(cord);

    const light = new THREE.PointLight(0xffb066, 6, 14, 2);
    lantern.add(light);

    group.add(lantern);
    lanterns.push({ lantern, light, phase: i * 1.7 });
  }

  function update(t) {
    hearth.intensity = 22 + Math.sin(t * 1.7) * 1.4;
    for (const l of lanterns) {
      l.light.intensity = 6 + Math.sin(t * 2.1 + l.phase) * 0.6;
      l.lantern.position.y += Math.sin(t * 0.9 + l.phase) * 0.0006;
    }
  }

  return { group, update };
}

function buildPoster(radius) {
  const { angle, width, height, elevation } = CONFIG.poster;
  const group = new THREE.Group();
  group.position.set(Math.cos(angle) * radius, elevation, Math.sin(angle) * radius);
  group.lookAt(0, elevation, 0);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.22, height + 0.22, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x3b2a3e, roughness: 0.65 }),
  );
  frame.position.z = 0.06;
  frame.receiveShadow = true;
  group.add(frame);

  const texture = new THREE.TextureLoader().load(
    new URL(
      "../../assets/images/characters/martina/martina4.webp",
      import.meta.url,
    ).href,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  art.position.z = 0.11;
  group.add(art);

  const wash = new THREE.SpotLight(0xffd7ae, 14, 8, 0.7, 0.5, 2);
  wash.position.set(0, height * 0.75, 1.6);
  wash.target = art;
  group.add(wash);

  return group;
}

export function buildMotes() {
  const { count, spread } = CONFIG.motes;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread * 2;
    positions[i * 3 + 1] = Math.random() * CONFIG.room.height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 2;
    speeds[i] = 0.3 + Math.random() * 0.9;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xffd7a8,
      size: 0.055,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  function update(dt, t) {
    const p = geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      p[i * 3 + 1] += speeds[i] * CONFIG.motes.rise * dt;
      p[i * 3] += Math.sin(t * 0.4 + i) * 0.0015;
      if (p[i * 3 + 1] > CONFIG.room.height) p[i * 3 + 1] = 0;
    }
    geometry.attributes.position.needsUpdate = true;
  }

  return { points, update };
}
