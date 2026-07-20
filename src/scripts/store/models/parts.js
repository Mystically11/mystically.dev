import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const MATERIAL_DEFAULTS = {
  color: 0xffb27a,
  emissive: 0x000000,
  emissiveIntensity: 0,
  roughness: 0.5,
  metalness: 0.2,
};

export function createMaterial(spec) {
  return new THREE.MeshStandardMaterial({ ...MATERIAL_DEFAULTS, ...spec });
}

export function partGeometry(part) {
  const geo = new THREE.BoxGeometry(...part.size);
  const matrix = new THREE.Matrix4();
  matrix.makeRotationFromEuler(new THREE.Euler(...(part.rot ?? [0, 0, 0])));
  matrix.setPosition(...part.at);
  geo.applyMatrix4(matrix);
  return geo;
}

export function fitToBox(box, { size, axis = "x", span = 2.6 }) {
  const extent = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(extent);
  box.getCenter(center);
  return { center, scale: (size * span) / (extent[axis] || 1) };
}

export function buildFromParts(parts, { size, axis = "x", span = 2.6 }) {
  const geometries = parts.map(partGeometry);
  const merged = mergeGeometries(geometries, true);
  for (const geo of geometries) geo.dispose();

  merged.groups.forEach((group, i) => {
    group.materialIndex = parts[i].material ?? 0;
  });

  merged.computeBoundingBox();
  const { center, scale } = fitToBox(merged.boundingBox, { size, axis, span });
  const height =
    (merged.boundingBox.max.y - merged.boundingBox.min.y) * scale;

  merged.translate(-center.x, -merged.boundingBox.min.y, -center.z);
  merged.scale(scale, scale, scale);
  merged.computeVertexNormals();

  return { geometry: merged, height };
}
