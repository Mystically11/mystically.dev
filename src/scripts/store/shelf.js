import * as THREE from "three";
import { CONFIG } from "./config.js";
import { getModel } from "./models/index.js";
import { buildFromParts, createMaterial } from "./models/parts.js";

function buildItem(product, size) {
  const model = getModel(product.shape);

  if (model) {
    const { geometry, height } = buildFromParts(model.PARTS, {
      size,
      ...model.FIT,
    });
    return {
      geometry,
      height,
      materials: model.MATERIALS.map(createMaterial),
      accent: new THREE.Color(model.ACCENT),
      upright: true,
    };
  }

  const color = new THREE.Color(product.color || "#ffb27a");
  const cube = new THREE.BoxGeometry(size * 1.4, size * 1.4, size * 1.4);
  cube.translate(0, size * 0.7, 0);
  return {
    geometry: cube,
    height: size * 1.4,
    materials: [
      createMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.35,
      }),
    ],
    accent: color,
    upright: false,
  };
}

export function buildShelf(products) {
  const group = new THREE.Group();
  const items = [];
  const { radius, arc, rotation, pedestalHeight, pedestalRadius, itemLift } =
    CONFIG.shelf;

  const pedestalMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b2c39,
    roughness: 0.55,
    metalness: 0.15,
  });

  const count = products.length;

  products.forEach((product, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const angle = rotation - arc / 2 + arc * t;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const slot = new THREE.Group();
    slot.position.set(x, 0, z);
    slot.lookAt(0, 0, 0);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(
        pedestalRadius,
        pedestalRadius * 1.18,
        pedestalHeight,
        28,
      ),
      pedestalMaterial,
    );
    pedestal.position.y = pedestalHeight / 2;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    slot.add(pedestal);

    const built = buildItem(product, CONFIG.shelf.itemSize);
    const color = built.accent;

    const mesh = new THREE.Mesh(
      built.geometry,
      built.materials.length === 1 ? built.materials[0] : built.materials,
    );
    mesh.position.y = pedestalHeight + itemLift;
    mesh.castShadow = true;
    mesh.userData.product = product;
    slot.add(mesh);

    const glow = new THREE.PointLight(color, 2.2, 5, 2);
    glow.position.y = pedestalHeight + 0.15;
    slot.add(glow);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(pedestalRadius * 0.9, pedestalRadius * 1.15, 40),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.02;
    slot.add(halo);

    group.add(slot);

    items.push({
      product,
      slot,
      mesh,
      glow,
      halo,
      angle,
      baseY: pedestalHeight + itemLift,
      centerY: pedestalHeight + itemLift + built.height / 2,
      materials: built.materials,
      baseEmissive: built.materials.map((m) => m.emissiveIntensity),
      upright: built.upright,
      phase: i * 0.9,
      hovered: false,
      selected: false,
    });
  });

  function update(dt, t) {
    for (const item of items) {
      const spin = item.selected ? CONFIG.shelf.spin * 2.2 : CONFIG.shelf.spin;
      item.mesh.rotation.y += spin * dt;
      if (item.upright) {
        item.mesh.rotation.z = Math.sin(t * 1.1 + item.phase) * 0.05;
      } else {
        item.mesh.rotation.x += spin * 0.25 * dt;
      }
      item.mesh.position.y =
        item.baseY + Math.sin(t * 1.3 + item.phase) * CONFIG.shelf.bob;

      const target = item.selected || item.hovered ? CONFIG.focus.scale : 1;
      item.mesh.scale.lerp(
        new THREE.Vector3(target, target, target),
        1 - Math.pow(0.001, dt),
      );

      const lit = item.selected ? 3.15 : item.hovered ? 2 : 1;
      item.materials.forEach((material, i) => {
        const target = item.baseEmissive[i] * lit;
        material.emissiveIntensity +=
          (target - material.emissiveIntensity) * Math.min(1, dt * 8);
      });
      item.glow.intensity = 2.2 + (item.selected ? 2.4 : 0);
      item.halo.material.opacity = item.selected || item.hovered ? 0.42 : 0.22;
    }
  }

  function focusPoint(item, camera) {
    const outward = new THREE.Vector3(
      Math.cos(item.angle),
      0,
      Math.sin(item.angle),
    );
    const target = new THREE.Vector3(
      outward.x * radius,
      item.centerY,
      outward.z * radius,
    );

    const dir = new THREE.Vector3(
      camera.position.x - target.x,
      0,
      camera.position.z - target.z,
    );
    if (dir.lengthSq() < 1e-4 || dir.dot(outward) <= 0) dir.copy(outward);
    dir.normalize();

    const pos = target.clone().addScaledVector(dir, CONFIG.focus.distance);
    pos.y = item.centerY + CONFIG.focus.height;
    return { pos, target };
  }

  return { group, items, update, focusPoint };
}
