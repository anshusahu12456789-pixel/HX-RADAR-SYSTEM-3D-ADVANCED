
import * as THREE from 'three';
import { loadAllSceneAssets } from './scene-assets.js';

const sceneObjects = {
  earth: null,
  clouds: null,
  satellite: null,
  radarBeam: null,
  aircraft: null
};

const sceneViews = {};
let animationStarted = false;
let earthDirection = 0;
let aircraftDirection = 0;
let aircraftZoom = 0;
let satelliteAngle = 0;

function createRenderer(containerId, background) {
  const container = document.getElementById(containerId);
  if (!container) return null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    1000
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.replaceChildren(renderer.domElement);

  sceneViews[containerId] = {
    container: container,
    scene: scene,
    camera: camera,
    renderer: renderer
  };

  return sceneViews[containerId];
}

function addLighting(scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 1.5);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(5, 4, 6);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x00ff88, 18, 20);
  rimLight.position.set(-4, 2, -3);
  scene.add(rimLight);
}

function createEarthScene() {
  const view = createRenderer('earthScene', 0x020b12);
  if (!view) return;

  view.camera.position.set(0, 0, 4.2);
  addLighting(view.scene);

  const earthGeometry = new THREE.SphereGeometry(1.25, 96, 96);

  const earthMaterial = new THREE.MeshStandardMaterial({
    color: 0x245c83,
    roughness: 0.9,
    metalness: 0.05
  });

  const earth = new THREE.Mesh(earthGeometry, earthMaterial);
  view.scene.add(earth);
  sceneObjects.earth = earth;

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });

  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.27, 96, 96),
    cloudMaterial
  );

  view.scene.add(clouds);
  sceneObjects.clouds = clouds;

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 96, 96),
    new THREE.MeshBasicMaterial({
      color: 0x00aaff,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide
    })
  );

  view.scene.add(atmosphere);
}

function createSatelliteFallback() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.22, 0.32),
    new THREE.MeshStandardMaterial({
      color: 0xb9c6d2,
      metalness: 0.8,
      roughness: 0.3
    })
  );

  group.add(body);

  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x164a88,
    metalness: 0.5,
    roughness: 0.35
  });

  [-1, 1].forEach(function (side) {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.035, 0.32),
      panelMaterial
    );

    panel.position.x = side * 0.52;
    group.add(panel);
  });

  return group;
}

function createSatelliteOrbit() {
  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.006, 8, 128),
    new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.5
    })
  );

  orbit.rotation.x = Math.PI / 2.4;
  sceneViews.earth.scene.add(orbit);

  const satellite = createSatelliteFallback();
  satellite.scale.setScalar(0.55);
  sceneViews.earth.scene.add(satellite);

  sceneObjects.satellite = satellite;
}

function createRadarScene() {
  const view = createRenderer('radarScene', 0x020b0a);
  if (!view) return;

  view.camera.position.set(0, 0, 5);
  addLighting(view.scene);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.65
  });

  [0.65, 1.25, 1.85, 2.4].forEach(function (radius) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.009, 8, 128),
      ringMaterial
    );

    view.scene.add(ring);
  });

  const beamGroup = new THREE.Group();

  const beam = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(2.35, 0, 0)
    ]),
    new THREE.LineBasicMaterial({
      color: 0x39ff88
    })
  );

  beamGroup.add(beam);
  view.scene.add(beamGroup);
  sceneObjects.radarBeam = beamGroup;

  const center = new THREE.Mesh(
    new THREE.CircleGeometry(0.07, 32),
    new THREE.MeshBasicMaterial({ color: 0x39ff88 })
  );

  view.scene.add(center);
}

function createAircraftScene() {
  const view = createRenderer('aircraftScene', 0x061019);
  if (!view) return;

  view.camera.position.set(0, 0.5, 5);
  addLighting(view.scene);

  const fallback = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 2.5, 12),
    new THREE.MeshStandardMaterial({
      color: 0x87969e,
      metalness: 0.65,
      roughness: 0.4
    })
  );

  body.rotation.x = Math.PI / 2;
  fallback.add(body);

  const wingMaterial = new THREE.MeshStandardMaterial({
    color: 0x647780,
    metalness: 0.6,
    roughness: 0.45
  });

  const wings = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.07, 0.65),
    wingMaterial
  );

  fallback.add(wings);

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.06, 0.35),
    wingMaterial
  );

  tail.position.z = 0.9;
  fallback.add(tail);

  view.scene.add(fallback);
  sceneObjects.aircraft = fallback;
}

function applyEarthTextures(textures) {
  if (!textures || !sceneObjects.earth) return;

  const surface = textures.surface || textures.day;
  const clouds = textures.clouds;

  if (surface) {
    surface.colorSpace = THREE.SRGBColorSpace;
    sceneObjects.earth.material.map = surface;
    sceneObjects.earth.material.color.set(0xffffff);
    sceneObjects.earth.material.needsUpdate = true;
  }

  if (clouds && sceneObjects.clouds) {
    clouds.colorSpace = THREE.SRGBColorSpace;
    sceneObjects.clouds.material.map = clouds;
    sceneObjects.clouds.material.needsUpdate = true;
  }
}

function getModelObject(model) {
  if (!model) return null;
  if (model.scene && model.scene.isObject3D) return model.scene;
  if (model.isObject3D) return model;
  return null;
}

async function loadVisualAssets() {
  try {
    const assets = await loadAllSceneAssets();

    applyEarthTextures(assets.earthTextures);

    const satellite = getModelObject(assets.satellite);
    if (satellite && sceneViews.earth) {
      sceneViews.earth.scene.remove(sceneObjects.satellite);
      satellite.scale.multiplyScalar(0.55);
      sceneViews.earth.scene.add(satellite);
      sceneObjects.satellite = satellite;
    }

    const aircraft = getModelObject(assets.aircraft);
    if (aircraft && sceneViews.aircraftScene) {
      const aircraftView = sceneViews.aircraftScene;

      aircraftView.scene.remove(sceneObjects.aircraft);

      const bounds = new THREE.Box3().setFromObject(aircraft);
      const size = new THREE.Vector3();
      bounds.getSize(size);

      const largestDimension = Math.max(size.x, size.y, size.z);

      if (largestDimension > 0) {
        aircraft.scale.multiplyScalar(2.7 / largestDimension);
      }

      aircraft.position.set(0, 0, 0);
      aircraftView.scene.add(aircraft);
      sceneObjects.aircraft = aircraft;
    }

    assets.errors.forEach(function (error) {
      console.warn('Asset not loaded:', error.asset, error.message);
    });
  } catch (error) {
    console.error('3D asset loading failed:', error);
  }
}

function resizeScenes() {
  Object.values(sceneViews).forEach(function (view) {
    const width = view.container.clientWidth;
    const height = view.container.clientHeight;

    if (!width || !height) return;

    view.camera.aspect = width / height;
    view.camera.updateProjectionMatrix();
    view.renderer.setSize(width, height);
  });
}

function animate() {
  requestAnimationFrame(animate);

  if (sceneObjects.earth) {
    sceneObjects.earth.rotation.y += 0.0015 + earthDirection * 0.001;
  }

  if (sceneObjects.clouds) {
    sceneObjects.clouds.rotation.y += 0.0019 + earthDirection * 0.001;
  }

  if (sceneObjects.satellite && sceneViews.earth) {
    satelliteAngle += 0.008;

    sceneObjects.satellite.position.set(
      Math.cos(satelliteAngle) * 1.85,
      Math.sin(satelliteAngle) * 0.72,
      Math.sin(satelliteAngle) * 0.35
    );

    sceneObjects.satellite.rotation.y += 0.015;
  }

  if (sceneObjects.radarBeam) {
    sceneObjects.radarBeam.rotation.z -= 0.018;
  }

  if (sceneObjects.aircraft) {
    sceneObjects.aircraft.rotation.y +=
      0.006 + aircraftDirection * 0.012;

    sceneObjects.aircraft.rotation.z =
      Math.sin(Date.now() * 0.0006) * 0.035;
  }

  Object.values(sceneViews).forEach(function (view) {
    view.renderer.render(view.scene, view.camera);
  });
}

export function setEarthDirection(direction) {
  earthDirection = Math.max(-1, Math.min(1, direction));
}

export function centerEarth() {
  earthDirection = 0;
  if (sceneObjects.earth) {
    sceneObjects.earth.rotation.y = 0;
  }
}

export function setAircraftDirection(direction) {
  aircraftDirection = Math.max(-1, Math.min(1, direction));
}

export function centerAircraft() {
  aircraftDirection = 0;
  aircraftZoom = 0;

  if (sceneObjects.aircraft) {
    sceneObjects.aircraft.rotation.set(0, 0, 0);
  }

  const view = sceneViews.aircraftScene;
  if (view) {
    view.camera.position.set(0, 0.5, 5);
  }
}

export function zoomAircraft(direction) {
  const view = sceneViews.aircraftScene;
  if (!view) return;

  aircraftZoom = Math.max(-2, Math.min(3, aircraftZoom + direction));

  view.camera.position.z = 5 + aircraftZoom * 0.7;
}

export function initScenes() {
  if (animationStarted) return;

  createEarthScene();
  createSatelliteOrbit();
  createRadarScene();
  createAircraftScene();

  window.hxScenes = {
    setEarthDirection,
    centerEarth,
    setAircraftDirection,
    centerAircraft,
    zoomAircraft
  };

  window.addEventListener('resize', resizeScenes);

  animationStarted = true;
  animate();

  loadVisualAssets();
}
  
