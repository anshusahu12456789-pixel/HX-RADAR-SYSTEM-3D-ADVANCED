
import * as THREE from 'three';

const scenes = {};
const renderers = {};
const cameras = {};
const objects = {};

let animationFrame = null;
let lastTime = 0;

const state = {
  earthDirection: 0,
  aircraftDirection: 0,
  aircraftZoom: 0,
  earthTarget: 0,
  aircraftTarget: 0,
  zoomTarget: 0
};

function createRenderer(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020a08);

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    1000
  );

  camera.position.set(0, 0, 6);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.replaceChildren(renderer.domElement);

  return {
    scene: scene,
    camera: camera,
    renderer: renderer,
    container: container
  };
}

function addLighting(scene) {
  const ambient = new THREE.AmbientLight(0x8fb9a6, 1.7);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 3);
  keyLight.position.set(4, 3, 5);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x20e8ff, 12, 20);
  rimLight.position.set(-4, 1, -3);
  scene.add(rimLight);
}

function createEarthScene() {
  const view = createRenderer('earthScene');
  if (!view) return;

  const earthGroup = new THREE.Group();
  view.scene.add(earthGroup);

  const geometry = new THREE.SphereGeometry(1.65, 96, 96);

  const material = new THREE.MeshStandardMaterial({
    color: 0x176b91,
    roughness: 0.82,
    metalness: 0.08
  });

  const earth = new THREE.Mesh(geometry, material);
  earthGroup.add(earth);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.72, 96, 96),
    new THREE.MeshBasicMaterial({
      color: 0x20e8ff,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide
    })
  );

  earthGroup.add(atmosphere);

  const satellite = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.3),
    new THREE.MeshStandardMaterial({
      color: 0xd5d9dc,
      metalness: 0.85,
      roughness: 0.25
    })
  );

  satellite.add(body);

  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x174b9c,
    metalness: 0.55,
    roughness: 0.3
  });

  const panelGeometry = new THREE.BoxGeometry(0.48, 0.025, 0.22);

  const leftPanel = new THREE.Mesh(panelGeometry, panelMaterial);
  leftPanel.position.x = -0.36;
  satellite.add(leftPanel);

  const rightPanel = new THREE.Mesh(panelGeometry, panelMaterial);
  rightPanel.position.x = 0.36;
  satellite.add(rightPanel);

  view.scene.add(satellite);

  view.camera.position.set(0, 0, 5.6);
  addLighting(view.scene);

  scenes.earth = view;
  objects.earth = earthGroup;
  objects.satellite = satellite;
}

function createRadarScene() {
  const view = createRenderer('radarScene');
  if (!view) return;

  const radarGroup = new THREE.Group();
  view.scene.add(radarGroup);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x39ff88,
    transparent: true,
    opacity: 0.65
  });

  [0.65, 1.2, 1.75, 2.3].forEach(function (radius) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.012, 8, 128),
      ringMaterial
    );

    radarGroup.add(ring);
  });

  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.025),
    new THREE.MeshBasicMaterial({
      color: 0x39ff88,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    })
  );

  beam.position.z = 0.04;
  radarGroup.add(beam);

  const center = new THREE.Mesh(
    new THREE.CircleGeometry(0.09, 32),
    new THREE.MeshBasicMaterial({
      color: 0x20e8ff
    })
  );

  center.position.z = 0.06;
  radarGroup.add(center);

  view.camera.position.set(0, 0, 6);
  addLighting(view.scene);

  scenes.radar = view;
  objects.radar = radarGroup;
  objects.radarBeam = beam;
}

function createAircraftScene() {
  const view = createRenderer('aircraftScene');
  if (!view) return;

  const aircraftGroup = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x7c9097,
    metalness: 0.75,
    roughness: 0.3
  });

  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 2.4, 12),
    bodyMaterial
  );

  body.rotation.x = -Math.PI / 2;
  aircraftGroup.add(body);

  const wingGeometry = new THREE.BoxGeometry(2.3, 0.07, 0.55);
  const wings = new THREE.Mesh(wingGeometry, bodyMaterial);
  wings.position.z = 0.15;
  aircraftGroup.add(wings);

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.06, 0.35),
    bodyMaterial
  );

  tail.position.z = 0.85;
  aircraftGroup.add(tail);

  aircraftGroup.rotation.x = Math.PI / 2;
  view.scene.add(aircraftGroup);

  view.camera.position.set(0, 0, 5.5);
  addLighting(view.scene);

  scenes.aircraft = view;
  objects.aircraft = aircraftGroup;
}

function resizeScenes() {
  Object.keys(scenes).forEach(function (key) {
    const view = scenes[key];
    const width = view.container.clientWidth;
    const height = view.container.clientHeight;

    if (!width || !height) return;

    view.camera.aspect = width / height;
    view.camera.updateProjectionMatrix();

    view.renderer.setSize(width, height);
  });
}

function animate(time) {
  animationFrame = requestAnimationFrame(animate);

  const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;

  state.earthDirection +=
    (state.earthTarget - state.earthDirection) * Math.min(delta * 4, 1);

  state.aircraftDirection +=
    (state.aircraftTarget - state.aircraftDirection) * Math.min(delta * 4, 1);

  state.aircraftZoom +=
    (state.zoomTarget - state.aircraftZoom) * Math.min(delta * 4, 1);

  if (objects.earth) {
    objects.earth.rotation.y += 0.12 * delta + state.earthDirection * delta;
  }

  if (objects.satellite) {
    const orbit = time * 0.00035;

    objects.satellite.position.set(
      Math.cos(orbit) * 2.25,
      Math.sin(orbit) * 1.35,
      Math.sin(orbit * 0.7) * 0.45
    );

    objects.satellite.rotation.y += 0.45 * delta;
  }

  if (objects.radarBeam) {
    objects.radarBeam.rotation.z -= 1.5 * delta;
  }

  if (objects.aircraft) {
    objects.aircraft.rotation.y += 0.18 * delta;
    objects.aircraft.rotation.z =
      Math.sin(time * 0.0006) * 0.12 + state.aircraftDirection * 0.25;

    objects.aircraft.position.x =
      Math.sin(time * 0.0004) * 0.2;
  }

  if (scenes.aircraft) {
    scenes.aircraft.camera.position.z = 5.5 + state.aircraftZoom;
  }

  Object.keys(scenes).forEach(function (key) {
    const view = scenes[key];
    view.renderer.render(view.scene, view.camera);
  });
}

export function initScenes() {
  createEarthScene();
  createRadarScene();
  createAircraftScene();

  window.addEventListener('resize', resizeScenes);

  resizeScenes();

  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
  }

  animationFrame = requestAnimationFrame(animate);
}

export function setEarthDirection(direction) {
  state.earthTarget = Math.max(-2, Math.min(2, direction));
}

export function centerEarth() {
  state.earthTarget = 0;
}

export function setAircraftDirection(direction) {
  state.aircraftTarget = Math.max(-2, Math.min(2, direction));
}

export function centerAircraft() {
  state.aircraftTarget = 0;
  state.zoomTarget = 0;
}

export function zoomAircraft(direction) {
  state.zoomTarget = Math.max(-2, Math.min(2, state.zoomTarget + direction * 0.5));
}
  
