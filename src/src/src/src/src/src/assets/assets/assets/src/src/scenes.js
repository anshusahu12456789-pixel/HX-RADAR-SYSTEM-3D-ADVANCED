
import * as THREE from 'three';
import { loadAllSceneAssets } from './scene-assets.js';
import {
  createStarfield,
  createAtmosphereGlow,
  createSpaceDust
} from './visual-effects.js';

const objects = {
  earth: null,
  clouds: null,
  satellite: null,
  radarBeam: null,
  aircraft: null,
  starfield: null,
  spaceDust: null
};

const views = {};
let animationStarted = false;
let earthDirection = 0;
let aircraftDirection = 0;
let aircraftZoom = 0;
let satelliteAngle = 0;
let aircraftTargetY = 0;
let aircraftTargetX = 0;

function createRenderer(id, background) {
  const container = document.getElementById(id);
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

  views[id] = { container, scene, camera, renderer };
  return views[id];
}

function addLighting(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));

  const sunlight = new THREE.DirectionalLight(0xffffff, 2.5);
  sunlight.position.set(5, 4, 6);
  scene.add(sunlight);

  const rim = new THREE.PointLight(0x00ff88, 18, 20);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
}

function createEarthScene() {
  const view = createRenderer('earthScene', 0x020b12);
  if (!view) return;

  view.camera.position.set(0, 0, 4.2);
  addLighting(view.scene);

  objects.starfield = createStarfield(THREE, view.scene);
  objects.spaceDust = createSpaceDust(THREE, view.scene);

  objects.earth = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 96, 96),
    new THREE.MeshStandardMaterial({
      color: 0x245c83,
      roughness: 0.9,
      metalness: 0.05
    })
  );
  view.scene.add(objects.earth);

  objects.clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.27, 96, 96),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    })
  );
  view.scene.add(objects.clouds);

  createAtmosphereGlow(THREE, view.scene, 1.32);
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
  const view = views.earth;
  if (!view) return;

  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.006, 8, 128),
    new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.5
    })
  );

  orbit.rotation.x = Math.PI / 2.4;
  view.scene.add(orbit);

  objects.satellite = createSatelliteFallback();
  objects.satellite.scale.setScalar(0.55);
  view.scene.add(objects.satellite);
}

function createRadarScene() {
  const view = createRenderer('radarScene', 0x020b0a);
  if (!view) return;

  view.camera.position.set(0, 0, 5);
  addLighting(view.scene);

  [0.65, 1.25, 1.85, 2.4].forEach(function (radius) {
    view.scene.add(new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.009, 8, 128),
      new THREE.MeshBasicMaterial({
        color: 0x00ff88,
        transparent: true,
        opacity: 0.65
      })
    ));
  });

  objects.radarBeam = new THREE.Group();

  objects.radarBeam.add(new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(2.35, 0, 0)
    ]),
    new THREE.LineBasicMaterial({ color: 0x39ff88 })
  ));

  view.scene.add(objects.radarBeam);
}

function createAircraftFallback() {
  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: 0x87969e,
    metalness: 0.65,
    roughness: 0.4
  });

  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 2.5, 12),
    material
  );
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const wings = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.07, 0.65),
    material
  );
  group.add(wings);

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.06, 0.35),
    material
  );
  tail.position.z = 0.9;
  group.add(tail);

  return group;
}

function createAircraftScene() {
  const view = createRenderer('aircraftScene', 0x061019);
  if (!view) return;

  view.camera.position.set(0, 0.5, 5);
  addLighting(view.scene);
  createStarfield(THREE, view.scene);

  objects.aircraft = createAircraftFallback();
  view.scene.add(objects.aircraft);
}

function getModelObject(model) {
  if (!model) return null;
  if (model.scene && model.scene.isObject3D) return model.scene;
  if (model.isObject3D) return model;
  return null;
}

function applyEarthTextures(textures) {
  if (!textures || !objects.earth) return;

  const surface = textures.surface || textures.day;
  const clouds = textures.clouds;

  if (surface) {
    surface.colorSpace = THREE.SRGBColorSpace;
    objects.earth.material.map = surface;
    objects.earth.material.color.set(0xffffff);
    objects.earth.material.needsUpdate = true;
  }

  if (clouds) {
    clouds.colorSpace = THREE.SRGBColorSpace;
    objects.clouds.material.map = clouds;
    objects.clouds.material.needsUpdate = true;
  }
}

async function loadVisualAssets() {
  try {
    const assets = await loadAllSceneAssets();
    applyEarthTextures(assets.earthTextures);

    const satellite = getModelObject(assets.satellite);

    if (satellite && views.earth) {
      views.earth.scene.remove(objects.satellite);
      satellite.scale.multiplyScalar(0.55);
      views.earth.scene.add(satellite);
      objects.satellite = satellite;
    }

    const aircraft = getModelObject(assets.aircraft);

    if (aircraft && views.aircraftScene) {
      views.aircraftScene.scene.remove(objects.aircraft);

      const bounds = new THREE.Box3().setFromObject(aircraft);
      const size = new THREE.Vector3();
      bounds.getSize(size);

      const largestDimension = Math.max(size.x, size.y, size.z);

      if (largestDimension > 0) {
        aircraft.scale.multiplyScalar(2.7 / largestDimension);
      }

      aircraft.position.set(0, 0, 0);
      views.aircraftScene.scene.add(aircraft);
      objects.aircraft = aircraft;
    }

    assets.errors.forEach(function (error) {
      console.warn('Asset not loaded:', error.asset, error.message);
    });
  } catch (error) {
    console.error('3D asset loading failed:', error);
  }
}

function resizeScenes() {
  Object.values(views).forEach(function (view) {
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

  if (objects.earth) {
    objects.earth.rotation.y += 0.0015 + earthDirection * 0.001;
  }

  if (objects.clouds) {
    objects.clouds.rotation.y += 0.0019 + earthDirection * 0.001;
  }

  if (objects.satellite) {
    satelliteAngle += 0.008;
    objects.satellite.position.set(
      Math.cos(satelliteAngle) * 1.85,
      Math.sin(satelliteAngle) * 0.72,
      Math.sin(satelliteAngle) * 0.35
    );
    objects.satellite.rotation.y += 0.015;
  }

  if (objects.spaceDust) {
    objects.spaceDust.rotation.y += 0.00015;
  }

  if (objects.radarBeam) {
    objects.radarBeam.rotation.z -= 0.018;
  }

  if (objects.aircraft) {
    objects.aircraft.rotation.y +=
      0.006 + aircraftDirection * 0.012;

    objects.aircraft.rotation.x +=
      (aircraftTargetX - objects.aircraft.rotation.x) * 0.06;

    objects.aircraft.rotation.z +=
      (aircraftTargetY - objects.aircraft.rotation.z) * 0.06;
  }

  Object.values(views).forEach(function (view) {
    view.renderer.render(view.scene, view.camera);
  });
}

export function setEarthDirection(direction) {
  earthDirection = Math.max(-1, Math.min(1, direction));
}

export function centerEarth() {
  earthDirection = 0;
  if (objects.earth) objects.earth.rotation.y = 0;
}

export function setAircraftDirection(direction) {
  aircraftDirection = Math.max(-1, Math.min(1, direction));
  aircraftTargetY = aircraftDirection * 0.5;
}

export function centerAircraft() {
  aircraftDirection = 0;
  aircraftTargetY = 0;
  aircraftTargetX = 0;
  aircraftZoom = 0;

  if (objects.aircraft) {
    objects.aircraft.rotation.set(0, 0, 0);
  }

  const view = views.aircraftScene;
  if (view) view.camera.position.set(0, 0.5, 5);
}

export function zoomAircraft(direction) {
  const view = views.aircraftScene;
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
  
