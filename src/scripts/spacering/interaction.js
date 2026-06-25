import * as THREE from "three";
import { CONFIG } from "./config.js";

export function createInteraction({ camera, canvas, nodes, stage }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const meshes = nodes.map((n) => n.mesh);
  const nodeOf = new Map(nodes.map((n) => [n.mesh, n]));
  let hovered = null;
  let selected = null;

  const card = buildCard();
  document.body.appendChild(card.el);
  const anchorPos = new THREE.Vector3();
  const mql = window.matchMedia("(max-width: 960px)");
  const isMobile = () => mql.matches;

  function setPointer(e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  function pick() {
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    return hit ? hit.object : null;
  }

  function select(node) {
    if (node === selected) return;
    selected = node;

    fillCard(card, node.member);
    const world = node.mesh.getWorldPosition(anchorPos);
    applyCardLayout();
    card.el.style.opacity = "1";
    card.el.style.pointerEvents = "auto";

    const dir = camera.position.clone().sub(world).normalize();
    const dest = world.clone().addScaledVector(dir, CONFIG.focus.distance);
    stage.flyTo(dest, world);
  }

  function deselect() {
    if (!selected) return;
    selected = null;
    card.el.style.opacity = "0";
    card.el.style.pointerEvents = "none";
    const ov = stage.getOverview();
    stage.flyTo(ov.pos, ov.target);
  }

  canvas.addEventListener("pointermove", (e) => {
    setPointer(e);
    const next = pick();
    canvas.style.cursor = next ? "pointer" : "default";
    hovered = next;
  });

  let downX = 0,
    downY = 0;
  canvas.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
  });

  canvas.addEventListener("click", (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    setPointer(e);
    const mesh = pick();
    if (mesh) select(nodeOf.get(mesh));
    else deselect();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") deselect();
  });

  window.addEventListener("resize", () => {
    if (selected) applyCardLayout();
  });

  function update(time) {
    for (const node of nodes) {
      let target = node.baseScale;
      if (node === selected) target = CONFIG.focus.scale;
      else if (node.mesh === hovered) target = 1.35;
      const s = node.mesh.scale.x + (target - node.mesh.scale.x) * 0.15;
      node.mesh.scale.setScalar(s);
    }
    if (selected) positionCard(selected);
  }

  function positionCard(node) {
    if (isMobile()) return;
    const v = anchorPos.clone().project(camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const dist = camera.position.distanceTo(anchorPos) || 1;
    const fov = THREE.MathUtils.degToRad(CONFIG.camera.fov);
    const worldR = (CONFIG.ring.nodeSize / 2) * node.mesh.scale.x;
    const screenR =
      (worldR / (dist * Math.tan(fov / 2))) * (window.innerHeight / 2);
    card.el.style.left = `${x}px`;
    card.el.style.top = `${y}px`;
    card.el.style.transform = `translate(${screenR + 24}px, -50%)`;
  }

  function applyCardLayout() {
    if (isMobile()) {
      Object.assign(card.el.style, {
        left: "12px",
        right: "12px",
        bottom: "12px",
        top: "auto",
        width: "auto",
        transform: "none",
      });
    } else {
      Object.assign(card.el.style, {
        right: "auto",
        bottom: "auto",
        top: "0",
        left: "0",
        width: "230px",
      });
    }
  }

  function focusMember(match) {
    const node = nodes.find((n) => match(n.member));
    if (node) select(node);
    return !!node;
  }

  return { update, getSelected: () => selected, focusMember, deselect };
}

function buildCard() {
  const el = document.createElement("a");
  el.target = "_blank";
  el.rel = "noopener";
  Object.assign(el.style, {
    position: "fixed",
    zIndex: "20",
    top: "0",
    left: "0",
    width: "230px",
    maxWidth: "calc(100vw - 24px)",
    boxSizing: "border-box",
    padding: "18px",
    background: "var(--bg)",
    borderRadius: "14px",
    fontFamily: "var(--font)",
    color: "var(--fg)",
    pointerEvents: "none",
    transition: "opacity 0.35s ease",
    textDecoration: "none",
    opacity: "0",
  });

  const name = document.createElement("h2");
  Object.assign(name.style, { fontSize: "18px", margin: "0" });

  const niche = document.createElement("p");
  Object.assign(niche.style, {
    color: "var(--fg-dim)",
    fontSize: "13px",
    margin: "4px 0 0",
    lineHeight: "1.4",
  });

  const socials = document.createElement("nav");
  Object.assign(socials.style, {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginTop: "12px",
  });

  const hint = document.createElement("p");
  hint.textContent = "hint: click on this card to visit this person's website!";
  Object.assign(hint.style, {
    color: "var(--fg-dim)",
    fontSize: "12px",
    margin: "6px 0 0 0",
  });

  el.append(name, niche, socials, hint);
  return { el, name, niche, socials };
}

function fillCard(card, member) {
  card.name.textContent = member.name || "Somehow, I don't know";
  card.niche.textContent = member.niche || "";
  card.el.href = member.website || "#";
  card.socials.innerHTML = "";
  for (const s of member.socials || []) {
    const a = document.createElement("a");
    a.href = s.url;
    a.textContent = s.name;
    a.target = "_blank";
    a.rel = "noopener";
    a.classList.add("card-social-link");
    card.socials.appendChild(a);
  }
}
