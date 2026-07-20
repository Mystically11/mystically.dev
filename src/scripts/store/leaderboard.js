import * as THREE from "three";
import { CONFIG } from "./config.js";

const PX = 256;
const PAD = 24;
const NAME_X = 150;
const COLUMN_GAP = 40;

function makeCanvas(aspect) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(PX * aspect);
  canvas.height = PX;
  return canvas;
}

function ellipsize(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;

  let cut = text.length;
  while (
    cut > 0 &&
    ctx.measureText(`${text.slice(0, cut)}…`).width > maxWidth
  ) {
    cut -= 1;
  }
  return `${text.slice(0, cut)}…`;
}

function plaqueTexture(rank, name, total, aspect) {
  const canvas = makeCanvas(aspect);
  const ctx = canvas.getContext("2d");

  ctx.font = "600 120px 'Google Sans Flex', system-ui, sans-serif";
  ctx.textBaseline = "middle";

  const amount = `${(total / 100).toFixed(0)} INR`;
  const amountWidth = ctx.measureText(amount).width;
  const nameWidth = canvas.width - PAD - amountWidth - COLUMN_GAP - NAME_X;

  ctx.fillStyle = rank === 1 ? "#ffe9c2" : "#e9cfae";
  ctx.textAlign = "left";
  ctx.fillText(`${rank}`, PAD, PX / 2);
  ctx.fillText(ellipsize(ctx, name, nameWidth), NAME_X, PX / 2);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffb27a";
  ctx.fillText(amount, canvas.width - PAD, PX / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildLeaderboard(entries) {
  const group = new THREE.Group();
  const { radius, angle, plaqueWidth, plaqueHeight, gap, baseHeight } =
    CONFIG.leaderboard;

  group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  group.lookAt(0, baseHeight, 0);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(plaqueWidth + 0.8, 5.6, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x36283a, roughness: 0.8 }),
  );
  board.position.y = baseHeight + 2.2;
  board.receiveShadow = true;
  group.add(board);

  const wash = new THREE.PointLight(CONFIG.leaderboard.color, 5, 9, 2);
  wash.position.set(0, baseHeight + 4.6, 1.2);
  group.add(wash);

  const rows = entries.slice(0, CONFIG.leaderboard.top);
  const plaques = [];

  rows.forEach((entry, i) => {
    const texture = plaqueTexture(
      i + 1,
      entry.username,
      entry.total,
      plaqueWidth / plaqueHeight,
    );
    const scale = i === 0 ? 1.18 : 1;

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueWidth * scale, plaqueHeight * scale),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      }),
    );
    plaque.position.set(0, baseHeight + 4.4 - i * (plaqueHeight + gap), 0.12);
    group.add(plaque);
    plaques.push({ plaque, phase: i * 0.6, top: i === 0 });
  });

  const heading = new THREE.Mesh(
    new THREE.PlaneGeometry(plaqueWidth, plaqueHeight * 0.9),
    new THREE.MeshBasicMaterial({
      map: headingTexture(plaqueWidth / (plaqueHeight * 0.9)),
      transparent: true,
      depthWrite: false,
    }),
  );
  heading.position.set(0, baseHeight + 5.2, 0.12);
  group.add(heading);

  function update(t) {
    for (const p of plaques) {
      if (!p.top) continue;
      p.plaque.material.opacity = 0.85 + Math.sin(t * 2) * 0.15;
    }
    wash.intensity = 5 + Math.sin(t * 1.4) * 0.5;
  }

  return { group, update, count: rows.length };
}

function headingTexture(aspect) {
  const canvas = makeCanvas(aspect);
  const ctx = canvas.getContext("2d");
  ctx.font = "600 96px 'Google Sans Flex', system-ui, sans-serif";
  ctx.fillStyle = "#ffcf9a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Leaderboard", canvas.width / 2, PX / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
