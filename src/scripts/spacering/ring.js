import * as THREE from "three";
import { CONFIG } from "./config.js";

const loader = new THREE.TextureLoader();
loader.crossOrigin = "anonymous";

export function buildRing(members) {
  const group = new THREE.Group();
  group.rotation.x = CONFIG.ring.tilt;

  const radius = ringRadius(members.length);

  group.add(makeBand(radius));
  group.add(makeDust(radius));

  const nodes = members.map((member, i) => {
    const angle = (i / members.length) * Math.PI * 2;
    const node = makeNode(member, angle, radius);
    group.add(node.mesh);
    return node;
  });

  return { group, nodes, radius };
}

function ringRadius(count) {
  const slot = CONFIG.ring.nodeSize * CONFIG.ring.spacing;
  const needed = (count * slot) / (2 * Math.PI);
  return Math.max(CONFIG.ring.radius, needed);
}

function makeBand(radius) {
  const geo = new THREE.TorusGeometry(radius, 0.015, 16, 220);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xc5a9ff,
    transparent: true,
    opacity: 0.9,
  });
  const band = new THREE.Mesh(geo, mat);
  band.rotation.x = Math.PI / 2;
  return band;
}

function makeDust(radius) {
  const n = 600;
  const positions = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = radius + (Math.random() - 0.5) * 1.6;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.6;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x9ab4ff,
    size: 0.06,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}

function makeNode(member, angle, radius) {
  const r = radius;
  const size = CONFIG.ring.nodeSize;

  const geo = new THREE.CircleGeometry(size / 2, 48);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,

    side: THREE.DoubleSide,
  });

  loader.load(
    member.avatar,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      mat.map = tex;
      mat.needsUpdate = true;
    },
    undefined,
    () => {
      mat.color.set(0xffffff);
    },
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(
    Math.cos(angle) * r,
    CONFIG.ring.nodeLift,
    Math.sin(angle) * r,
  );
  mesh.userData.member = member;

  return { mesh, member, angle, baseScale: 1 };
}
