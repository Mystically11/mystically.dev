import * as THREE from "three";
import { CONFIG } from "./config.js";
import { createStage } from "./scene.js";
import { buildStarfield } from "./starfield.js";
import { buildRing } from "./ring.js";
import { fetchMembers } from "./members.js";
import { createInteraction } from "./interaction.js";
import { buildClock } from "./clock.js";
import { initAudio } from "./audio.js";

const canvas = document.getElementById("scene");
const statusEl = document.getElementById("status");

initAudio({
  src: "/audio/music/2kki_rainbow_silhouette_world.mp3",
  title: "yume 2kki - rainbow silhouette world",
  nowPlayingEl: document.getElementById("now-playing"),
  labelEl: document.getElementById("now-playing-title"),
  toggleEl: document.getElementById("sound-toggle"),
});

const stage = createStage(canvas);
stage.scene.add(buildStarfield());

const clockFace = buildClock();
stage.scene.add(clockFace.group);

const clock = new THREE.Clock();
let ring = null;
let interaction = null;

async function init() {
  try {
    const members = await fetchMembers();
    members.socia;
    ring = buildRing(members);
    stage.scene.add(ring.group);
    stage.frameRing(ring.radius);
    clockFace.group.scale.setScalar(ring.radius / CONFIG.ring.radius);
    interaction = createInteraction({
      camera: stage.camera,
      canvas,
      nodes: ring.nodes,
      stage,
    });
    wireHudTriggers(interaction);
    statusEl.hidden = true;
  } catch (err) {
    console.error(err);
    statusEl.textContent = `Sorry! the ring didn't come to work today because: ${err.message}. Try again later?`;
  }
}

function wireHudTriggers(interaction) {
  for (const el of document.querySelectorAll("[data-focus-member]")) {
    el.addEventListener("click", () => {
      const key = el.dataset.focusMember.toLowerCase();
      interaction.focusMember(
        (m) => String(m.id) === key || (m.name || "").toLowerCase() === key,
      );
    });
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const t = clock.elapsedTime;

  const selected = interaction ? interaction.getSelected() : null;

  if (ring) {
    if (!selected) ring.group.rotation.y += CONFIG.ring.spin * dt;
    for (const node of ring.nodes) node.mesh.lookAt(stage.camera.position);
  }
  if (interaction) interaction.update(t);
  clockFace.update(stage.camera);

  stage.updateCamera(dt);
  if (!stage.isFlying()) stage.controls.update();
  stage.render();
}

init();
animate();
