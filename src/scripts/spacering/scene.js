import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { CONFIG } from "./config.js";

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x04050a, 0.012);

  const camera = new THREE.PerspectiveCamera(
    CONFIG.camera.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    1000,
  );
  camera.position.set(0, 4, CONFIG.camera.distance);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 40;

  scene.add(new THREE.AmbientLight(0x8090c0, 0.8));
  const key = new THREE.PointLight(0x9ab4ff, 1.2, 100);
  key.position.set(10, 12, 10);
  scene.add(key);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    CONFIG.bloom.strength,
    CONFIG.bloom.radius,
    CONFIG.bloom.threshold,
  );
  composer.addPass(bloom);

  const _overviewPos = new THREE.Vector3(0, 4, CONFIG.camera.distance);
  const _from = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _fromT = new THREE.Vector3();
  const _toT = new THREE.Vector3();
  let _t = 0,
    _dur = 0,
    _flying = false;

  function flyTo(toPos, toTarget, dur = CONFIG.focus.duration) {
    _from.copy(camera.position);
    _to.copy(toPos);
    _fromT.copy(controls.target);
    _toT.copy(toTarget);
    _t = 0;
    _dur = Math.max(0.0001, dur);
    _flying = true;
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
    }
  }

  const isFlying = () => _flying;
  const getOverview = () => ({
    pos: _overviewPos.clone(),
    target: new THREE.Vector3(0, 0, 0),
  });

  let framedRadius = 0;

  function fitDistance(radius) {
    const fovV = THREE.MathUtils.degToRad(camera.fov);
    const fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
    return (
      Math.max(radius / Math.tan(fovV / 2), radius / Math.tan(fovH / 2)) * 1.2
    );
  }
  function applyZoomLimits(radius) {
    controls.minDistance = Math.max(2, radius * 0.2);
    controls.maxDistance = fitDistance(radius) * 2.2;
  }
  function frameRing(radius) {
    framedRadius = radius;
    const dir = new THREE.Vector3(0, 4, 18).normalize();
    camera.position.copy(dir.multiplyScalar(fitDistance(radius)));
    _overviewPos.copy(camera.position);
    applyZoomLimits(radius);
    controls.update();
  }

  window.addEventListener("resize", () => {
    const w = window.innerWidth,
      h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    if (framedRadius) applyZoomLimits(framedRadius);
  });

  return {
    scene,
    camera,
    controls,
    renderer,
    frameRing,
    flyTo,
    updateCamera,
    isFlying,
    getOverview,
    render: () => composer.render(),
  };
}
