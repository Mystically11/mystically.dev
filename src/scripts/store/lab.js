import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { CONFIG } from "./config.js";
import { fitToBox, createMaterial } from "./models/parts.js";
import { MODELS } from "./models/index.js";

const BLANK = {
  PARTS: [{ size: [1, 0.6, 0.5], at: [0, 0.5, 0] }],
  MATERIALS: [{ color: 0xffb27a, roughness: 0.28, metalness: 0.35 }],
  FIT: { axis: "x", span: 2.6 },
  ACCENT: 0xffb27a,
};

const PRESETS = { ...MODELS, blank: BLANK };

const canvas = document.getElementById("scene");
const input = document.getElementById("parts-input");
const materialsInput = document.getElementById("materials-input");
const errorEl = document.getElementById("parse-error");
const listEl = document.getElementById("part-list");
const statsEl = document.getElementById("stats");
const presetEl = document.getElementById("preset");
const axisEl = document.getElementById("axis");
const spanEl = document.getElementById("span");
const nameEl = document.getElementById("model-name");
const wireEl = document.getElementById("wireframe");
const gridEl = document.getElementById("grid");
const spinEl = document.getElementById("spin");
const copyEl = document.getElementById("copy");
const copyNote = document.getElementById("copy-note");
const snapEl = document.getElementById("snap");
const modeEl = document.getElementById("mode");
const spaceEl = document.getElementById("space");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.room.fog);

const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
camera.position.set(1.9, 1.3, 2.5);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 0.8;
controls.maxDistance = 14;
controls.target.set(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xffc9a0, 0x2a1c26, 0.55));

const key = new THREE.PointLight(0xffa257, 12, 20, 2);
key.position.set(2.2, 3, 2.4);
scene.add(key);

const fill = new THREE.PointLight(0xffb066, 5, 18, 2);
fill.position.set(-2.6, 1.6, -2);
scene.add(fill);

const grid = new THREE.GridHelper(6, 24, 0xffb27a, 0x4a3040);
grid.material.transparent = true;
grid.material.opacity = 0.28;
scene.add(grid);

const bounds = new THREE.Box3Helper(new THREE.Box3(), 0xffb27a);
bounds.material.transparent = true;
bounds.material.opacity = 0.25;
scene.add(bounds);

const marker = new THREE.Box3Helper(new THREE.Box3(), 0xfff0dc);
marker.visible = false;
scene.add(marker);

const pivot = new THREE.Group();
const model = new THREE.Group();
pivot.add(model);
scene.add(pivot);

const UNIT = new THREE.BoxGeometry(1, 1, 1);

const gizmo = new TransformControls(camera, canvas);
gizmo.setSize(0.8);
gizmo.setSpace("local");
scene.add(gizmo);

gizmo.addEventListener("dragging-changed", (event) => {
  controls.enabled = !event.value;
  if (!event.value) refit();
});

gizmo.addEventListener("objectChange", () => {
  if (gizmo.object) syncFromMesh(gizmo.object);
});

let parts = [];
let palette = [];
let materials = [];
let fit = { axis: "x", span: 2.6 };
let highlighted = -1;
let marked = null;

function clearModel() {
  gizmo.detach();
  for (const child of [...model.children]) model.remove(child);
  for (const material of materials) material.dispose();
  materials = [];
}

function rebuild() {
  clearModel();

  materials = palette.map((spec) =>
    createMaterial({ ...spec, wireframe: wireEl.checked }),
  );

  parts.forEach((part, i) => {
    const slot = part.material ?? 0;
    const mesh = new THREE.Mesh(UNIT, materials[slot] ?? materials[0]);
    mesh.position.set(...part.at);
    mesh.rotation.set(...(part.rot ?? [0, 0, 0]));
    mesh.scale.set(...part.size);
    mesh.userData.index = i;
    model.add(mesh);
  });

  refit();
  renderList();
  applyHighlight();
}

function refit() {
  model.position.set(0, 0, 0);
  model.scale.set(1, 1, 1);
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  const { center, scale } = fitToBox(box, {
    size: CONFIG.shelf.itemSize,
    ...fit,
  });

  model.scale.setScalar(scale);
  model.position.copy(center).multiplyScalar(-scale);
  model.updateMatrixWorld(true);

  bounds.box.setFromObject(model);

  const extent = new THREE.Vector3();
  box.getSize(extent);
  statsEl.textContent = `${parts.length} parts - ${palette.length} materials - ${parts.length * 24} vertices - Raw ${extent.x.toFixed(2)} * ${extent.y.toFixed(2)} * ${extent.z.toFixed(2)} - Scale ${scale.toFixed(3)}`;
}

function rowLabel(part, i) {
  return `${i}  m${part.material ?? 0}  [${part.size.map(num).join(", ")}] @ [${part.at.map(num).join(", ")}]`;
}

function renderList() {
  listEl.replaceChildren();
  parts.forEach((part, i) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "part-row";
    row.dataset.index = String(i);
    row.textContent = rowLabel(part, i);
    row.addEventListener("click", () => select(highlighted === i ? -1 : i));
    listEl.append(row);
  });
}

function select(index) {
  highlighted = index;
  applyHighlight();
}

function applyHighlight() {
  marked = model.children.find((m) => m.userData.index === highlighted) ?? null;
  marker.visible = Boolean(marked);

  if (marked) gizmo.attach(marked);
  else gizmo.detach();

  for (const row of listEl.children) {
    row.classList.toggle("on", Number(row.dataset.index) === highlighted);
  }
}

const round = (n) => Number(n.toFixed(4));

function syncFromMesh(mesh) {
  const i = mesh.userData.index;
  const part = parts[i];
  if (!part) return;

  part.at = mesh.position.toArray().map(round);
  part.size = mesh.scale.toArray().map(round);

  const rot = [mesh.rotation.x, mesh.rotation.y, mesh.rotation.z].map(round);
  if (rot.some((v) => v !== 0)) part.rot = rot;
  else delete part.rot;

  input.value = `[\n${formatParts(parts)}\n]`;
  const row = listEl.children[i];
  if (row) row.textContent = rowLabel(part, i);
}

function evaluate(text, label) {
  const value = new Function(`return (${text})`)();
  if (!Array.isArray(value)) throw new Error(`${label}: expected an array`);
  return value;
}

function parse() {
  try {
    const nextPalette = evaluate(materialsInput.value, "materials");
    nextPalette.forEach((spec, i) => {
      if (spec === null || typeof spec !== "object")
        throw new Error(`material ${i}: expected an object`);
      if (spec.color === undefined)
        throw new Error(`material ${i}: needs a color`);
    });
    if (nextPalette.length === 0)
      throw new Error("materials: need at least one");

    const nextParts = evaluate(input.value, "parts");
    nextParts.forEach((part, i) => {
      if (!Array.isArray(part?.size) || part.size.length !== 3)
        throw new Error(`part ${i}: size must be three numbers`);
      if (!Array.isArray(part?.at) || part.at.length !== 3)
        throw new Error(`part ${i}: position must contain three axes`);
      if (part.rot && (!Array.isArray(part.rot) || part.rot.length !== 3))
        throw new Error(`part ${i}: rotation must contain three axes`);
      const slot = part.material ?? 0;
      if (!Number.isInteger(slot) || slot < 0 || slot >= nextPalette.length)
        throw new Error(
          `part ${i}: material ${slot} is outside the palette (0..${nextPalette.length - 1})`,
        );
    });

    palette = nextPalette;
    parts = nextParts;
    errorEl.hidden = true;
    rebuild();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
}

const num = (n) => String(Number(n.toFixed?.(4) ?? n));

function formatParts(list) {
  return list
    .map((part) => {
      const bits = [
        `size: [${part.size.map(num).join(", ")}]`,
        `at: [${part.at.map(num).join(", ")}]`,
      ];
      if (part.rot) bits.push(`rot: [${part.rot.map(num).join(", ")}]`);
      if (part.material) bits.push(`material: ${part.material}`);
      return `  { ${bits.join(", ")} },`;
    })
    .join("\n");
}

function hex(value) {
  return typeof value === "number"
    ? `0x${value.toString(16).padStart(6, "0")}`
    : JSON.stringify(value);
}

function formatMaterials(list) {
  return list
    .map((spec) => {
      const bits = Object.entries(spec).map(([key, value]) =>
        key === "color" || key === "emissive"
          ? `${key}: ${hex(value)}`
          : `${key}: ${num(value)}`,
      );
      return `  { ${bits.join(", ")} },`;
    })
    .join("\n");
}

function moduleSource() {
  const slug = (nameEl.value || "thing")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

  return `export const FIT = { axis: "${fit.axis}", span: ${fit.span} };

export const ACCENT = ${hex(palette[0].emissive ?? palette[0].color)};

export const MATERIALS = [
${formatMaterials(palette)}
];

export const PARTS = [
${formatParts(parts)}
];

// src/scripts/store/models/${slug}.js, then add it to models/index.js
`;
}

function loadPreset(key) {
  const preset = PRESETS[key] ?? PRESETS.blank;
  fit = { ...preset.FIT };
  axisEl.value = fit.axis;
  spanEl.value = String(fit.span);
  nameEl.value = key === "blank" ? "" : key;
  materialsInput.value = `[\n${formatMaterials(preset.MATERIALS)}\n]`;
  input.value = `[\n${formatParts(preset.PARTS)}\n]`;
  highlighted = -1;
  parse();
}

let debounce = null;
const reparse = () => {
  clearTimeout(debounce);
  debounce = setTimeout(parse, 220);
};

input.addEventListener("input", reparse);
materialsInput.addEventListener("input", reparse);

presetEl.addEventListener("change", () => loadPreset(presetEl.value));

axisEl.addEventListener("change", () => {
  fit.axis = axisEl.value;
  rebuild();
});

spanEl.addEventListener("input", () => {
  const value = Number(spanEl.value);
  if (Number.isFinite(value) && value > 0) {
    fit.span = value;
    rebuild();
  }
});

wireEl.addEventListener("change", () => {
  for (const material of materials) material.wireframe = wireEl.checked;
});

gridEl.addEventListener("change", () => {
  grid.visible = gridEl.checked;
  bounds.visible = gridEl.checked;
});

copyEl.addEventListener("click", async () => {
  const source = moduleSource();
  try {
    await navigator.clipboard.writeText(source);
    copyNote.textContent = "Copied!";
  } catch {
    console.log(source);
    copyNote.textContent = "Clipboard blocked, check console";
  }
  copyNote.hidden = false;
  setTimeout(() => (copyNote.hidden = true), 4000);
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;

canvas.addEventListener("pointerdown", (event) => {
  downAt = gizmo.axis ? null : { x: event.clientX, y: event.clientY };
});

canvas.addEventListener("pointerup", (event) => {
  if (!downAt || gizmo.dragging) return;
  const moved =
    Math.abs(event.clientX - downAt.x) + Math.abs(event.clientY - downAt.y);
  downAt = null;
  if (moved > 6) return;

  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hit = raycaster.intersectObjects(model.children, false)[0];
  select(hit ? hit.object.userData.index : -1);
});

const MODES = { w: "translate", e: "rotate", r: "scale" };

window.addEventListener("keydown", (event) => {
  const tag = event.target.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;

  const mode = MODES[event.key.toLowerCase()];
  if (mode) {
    gizmo.setMode(mode);
    modeEl.textContent = mode;
    return;
  }

  if (event.key === "Escape") select(-1);
  if (event.key === "x") {
    gizmo.setSpace(gizmo.space === "local" ? "world" : "local");
    spaceEl.textContent = gizmo.space;
  }
});

function applySnap() {
  const step = Number(snapEl.value);
  gizmo.setTranslationSnap(step || null);
  gizmo.setScaleSnap(step || null);
  gizmo.setRotationSnap(step ? THREE.MathUtils.degToRad(5) : null);
}

snapEl.addEventListener("change", applySnap);

function resize() {
  const rect = canvas.getBoundingClientRect();
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height, false);
}

window.addEventListener("resize", resize);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (spinEl.checked) pivot.rotation.y += CONFIG.shelf.spin * dt;
  if (bounds.visible) bounds.box.setFromObject(model);
  if (marker.visible && marked) marker.box.setFromObject(marked);
  controls.update();
  renderer.render(scene, camera);
}

resize();
applySnap();
loadPreset("horse");
animate();
