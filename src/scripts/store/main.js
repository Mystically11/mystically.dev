import * as THREE from "three";
import { createStage } from "./scene.js";
import { buildRoom, buildMotes } from "./room.js";
import { buildShelf } from "./shelf.js";
import { buildLeaderboard } from "./leaderboard.js";
import { createInteraction } from "./interaction.js";
import { createNeigh } from "./models/horse.js";

const canvas = document.getElementById("scene");
const statusEl = document.getElementById("status");
const panel = document.getElementById("panel");
const panelName = document.getElementById("panel-name");
const panelDesc = document.getElementById("panel-desc");
const panelPrice = document.getElementById("panel-price");
const panelClose = document.getElementById("panel-close");
const buyForm = document.getElementById("buy-form");
const buyButton = document.getElementById("buy-button");
const buyError = document.getElementById("buy-error");

const neigh = createNeigh();

const stage = createStage(canvas);
const room = buildRoom();
const motes = buildMotes();
stage.scene.add(room.group, motes.points);

const clock = new THREE.Clock();
let shelf = null;
let board = null;
let interaction = null;
let current = null;

async function load(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} responded ${res.status}`);
  return res.json();
}

function rupees(paisa) {
  return `${(paisa / 100).toFixed(2)} INR`;
}

function showPanel(product) {
  current = product;
  if (!product) {
    panel.hidden = true;
    return;
  }
  if (product.shape === "horse") neigh();
  panelName.textContent = product.name;
  panelDesc.textContent = product.description ?? "";
  panelPrice.textContent = rupees(product.price);
  buyError.hidden = true;
  panel.hidden = false;
}

panelClose.addEventListener("click", () => interaction?.clear());

buyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!current) return;

  buyButton.disabled = true;
  buyButton.textContent = "please wait";
  buyError.hidden = true;

  try {
    const res = await fetch("/api/store/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ slug: current.slug, quantity: 1 }],
      }),
    });

    const body = await res.json();
    if (!res.ok)
      throw new Error(body.error ?? `Checkout failed (${res.status})`);
    if (!body.checkoutUrl) throw new Error("No checkout URL came back");

    window.location.href = body.checkoutUrl;
  } catch (err) {
    buyError.textContent = err.message;
    buyError.hidden = false;
    buyButton.disabled = false;
    buyButton.textContent = "buy";
  }
});

async function init() {
  try {
    const [products, patrons] = await Promise.all([
      load("/api/store/products"),
      load("/api/store/leaderboard").catch(() => []),
    ]);

    if (products.length === 0) {
      statusEl.textContent =
        "Dude there's nothing here 😭 @mystically Brochacho Check yo db";
      return;
    }

    shelf = buildShelf(products);
    stage.scene.add(shelf.group);

    board = buildLeaderboard(patrons);
    stage.scene.add(board.group);

    interaction = createInteraction({
      canvas,
      camera: stage.camera,
      shelf,
      stage,
      onSelect: showPanel,
    });

    statusEl.hidden = true;
    stage.playIntro();
  } catch (err) {
    console.error(err);
    statusEl.textContent = `The shop is closed. Why? Because: ${err.message}`;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;

  room.update(t);
  motes.update(dt, t);
  shelf?.update(dt, t);
  board?.update(t);

  stage.updateCamera(dt);
  if (!stage.isFlying()) stage.controls.update();
  stage.render();
}

init();
animate();
