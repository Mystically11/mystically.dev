import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { CONFIG } from "./config.js";

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CONFIG.room.fog);
  scene.fog = new THREE.FogExp2(CONFIG.room.fog, CONFIG.room.fogDensity);

  const camera = new THREE.PerspectiveCamera(
    CONFIG.camera.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    200,
  );
  camera.position.set(0, CONFIG.camera.introHeight, CONFIG.camera.distance);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = CONFIG.camera.minDistance;
  controls.maxDistance = CONFIG.camera.maxDistance;
  controls.minPolarAngle = CONFIG.camera.minPolar;
  controls.maxPolarAngle = CONFIG.camera.maxPolar;
  controls.target.set(0, 0, CONFIG.camera.distance - CONFIG.camera.introReach);
  controls.enabled = false;
  controls.update();

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      CONFIG.bloom.strength,
      CONFIG.bloom.radius,
      CONFIG.bloom.threshold,
    ),
  );

  const _overviewPos = new THREE.Vector3(
    0,
    CONFIG.camera.height,
    CONFIG.camera.distance,
  );
  const _overviewTarget = new THREE.Vector3(0, 1.4, 0);
  const _from = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _fromT = new THREE.Vector3();
  const _toT = new THREE.Vector3();
  let _t = 0;
  let _dur = 0;
  let _flying = false;
  let _onArrive = null;

  function flyTo(toPos, toTarget, dur = CONFIG.focus.duration) {
    _from.copy(camera.position);
    _to.copy(toPos);
    _fromT.copy(controls.target);
    _toT.copy(toTarget);
    _t = 0;
    _dur = Math.max(0.0001, dur);
    _flying = true;

    const reach = toPos.distanceTo(toTarget);
    controls.minDistance = Math.min(CONFIG.camera.minDistance, reach * 0.6);
    controls.maxDistance = Math.max(CONFIG.camera.maxDistance, reach * 2.5);
  }

  function playIntro() {
    flyTo(_overviewPos, _overviewTarget, CONFIG.camera.introDuration);
    controls.minDistance = CONFIG.camera.minDistance;
    controls.maxDistance = CONFIG.camera.maxDistance;
    _onArrive = () => {
      controls.enabled = true;
    };
  }

  function flyHome() {
    flyTo(_overviewPos, _overviewTarget);
    controls.minDistance = CONFIG.camera.minDistance;
    controls.maxDistance = CONFIG.camera.maxDistance;
  }

  function updateCamera(dt) {
    if (!_flying) return;
    _t = Math.min(1, _t + dt / _dur);
    const e = _t < 0.5 ? 2 * _t * _t : 1 - Math.pow(-2 * _t + 2, 2) / 2;
    camera.position.lerpVectors(_from, _to, e);
    controls.target.lerpVectors(_fromT, _toT, e);
    camera.lookAt(controls.target);
    if (_t >= 1) {
      _flying = false;
      controls.update();
      _onArrive?.();
      _onArrive = null;
    }
  }

  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  });

  return {
    scene,
    camera,
    controls,
    renderer,
    flyTo,
    flyHome,
    playIntro,
    updateCamera,
    isFlying: () => _flying,
    render: () => composer.render(),
  };
}
