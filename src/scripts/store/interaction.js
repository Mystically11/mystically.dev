import * as THREE from "three";

export function createInteraction({ canvas, camera, shelf, stage, onSelect }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const meshes = shelf.items.map((item) => item.mesh);

  let selected = null;
  let hovered = null;
  let downAt = null;

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    if (!hit) return null;
    return shelf.items.find((item) => item.mesh === hit.object) ?? null;
  }

  function select(item) {
    if (selected) selected.selected = false;
    selected = item;
    if (item) {
      item.selected = true;
      const { pos, target } = shelf.focusPoint(item, camera);
      stage.flyTo(pos, target);
    } else {
      stage.flyHome();
    }
    onSelect(item ? item.product : null);
  }

  canvas.addEventListener("pointermove", (event) => {
    const item = pick(event);
    if (hovered && hovered !== item) hovered.hovered = false;
    hovered = item;
    if (hovered) hovered.hovered = true;
    canvas.style.cursor = item ? "pointer" : "grab";
  });

  canvas.addEventListener("pointerdown", (event) => {
    downAt = { x: event.clientX, y: event.clientY };
  });

  canvas.addEventListener("pointerup", (event) => {
    if (!downAt) return;
    const moved =
      Math.abs(event.clientX - downAt.x) + Math.abs(event.clientY - downAt.y);
    downAt = null;
    if (moved > 6) return;

    const item = pick(event);
    select(item && item !== selected ? item : null);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected) select(null);
  });

  return {
    select,
    clear: () => select(null),
    getSelected: () => selected,
    selectBySlug: (slug) =>
      select(shelf.items.find((i) => i.product.slug === slug) ?? null),
  };
}
