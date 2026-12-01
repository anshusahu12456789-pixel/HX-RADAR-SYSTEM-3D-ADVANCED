
import * as THREE from 'three';
import {
  loadEarthAssets,
  loadSatelliteAsset
} from './scene-assets.js';

import {
  createStarfield,
  createAtmosphereGlow,
  createSpaceDust
} from './visual-effects.js';

const views = {};
const objects = {};

let animationStarted = false;
let earthDirection = 0;
let aircraftDirection = 0;
let aircraftZoom = 0;
let satelliteAngle = 0;

function createRenderer(containerId, cameraPosition) {
  const container = document.getElementById(containerId);

  if (!container) {
    console.error('Scene container not found:', containerId);
    return null;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020807);

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    500
  );

  camera.position.set(
    cameraPosition.x,
    cameraPosition.y,
    cameraPosition.z
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  return { container, scene, camera, renderer };
}

function addLighting(scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 1.5);
  scene.add(ambient);

  const mainLight = new THREE.DirectionalLight(0xffffff, 2.5);
  mainLight.position.set(5, 7, 8);
  mainLight.castShadow = true;
  scene.add(mainLight);

  const blueLight = new THREE.PointLight(0x168cff, 2.5, 30);
  blueLight.position.set(-5, 2, -4);
  scene.add(blueLight);

  const greenLight = new THREE.PointLight(0x16ff9b, 1.2, 20);
  greenLight.position.set(4, -3, 4);
  scene.add(greenLight);
}

function createEarthScene() {
  const view = createRenderer('earthScene', {
    x: 0,
    y: 1.5,
    z: 4.2
  });

  if (!view) return;

  views.earth = view;
  addLighting(view.scene);

  const earthGroup = new THREE.Group();
  view.scene.add(earthGroup);

  const earthGeometry = new THREE.SphereGeometry(1.25, 96, 96);

  const earthMaterial = new THREE.MeshStandardMaterial({
    color: 0x176ca5,
    roughness: 0.85,
    metalness: 0.05
  });

  const earth = new THREE.Mesh(earthGeometry, earthMaterial);
  earth.castShadow = true;
  earth.receiveShadow = true;
  earthGroup.add(earth);

  const cloudGeometry = new THREE.SphereGeometry(1.275, 96, 96);

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });

  const clouds = new THREE.Mesh(cloudGeometry, cloudMaterial);
  earthGroup.add(clouds);

  createAtmosphereGlow(THREE, view.scene, 1.32);

  createStarfield(THREE, view.scene);
  createSpaceDust(THREE, view.scene);

  objects.earthGroup = earthGroup;
  objects.earth = earth;
  objects.clouds = clouds;
}

function createSatelliteFallback() {
  const satellite = new THREE.Group();

  const gold = new THREE.MeshStandardMaterial({
    color: 0xb58a3b,
    metalness: 0.8,
    roughness: 0.35
  });

  const silver = new THREE.MeshStandardMaterial({
    color: 0x9daab5,
    metalness: 0.85,
    roughness: 0.25
  });

  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x174f9b,
    metalness: 0.55,
    roughness: 0.3,
    side: THREE.DoubleSide
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.42, 0.35),
    gold
  );

  satellite.add(body);

  const panelGeometry = new THREE.BoxGeometry(0.85, 0.035, 0.48);

  const leftPanel = new THREE.Mesh(panelGeometry, panelMaterial);
  leftPanel.position.x = -0.67;
  satellite.add(leftPanel);

  const rightPanel = new THREE.Mesh(panelGeometry, panelMaterial);
  rightPanel.position.x = 0.67;
  satellite.add(rightPanel);

  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.65, 12),
    silver
  );

  antenna.position.y = 0.48;
  satellite.add(antenna);

  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.22,
      24,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2
    ),
    silver
  );

  dish.rotation.x = Math.PI;
  dish.position.y = 0.55;
  satellite.add(dish);

  return satellite;
}

function createSatelliteOrbit() {
  const orbit = new THREE.Group();
  views.earth.scene.add(orbit);

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.008, 8, 180),
    new THREE.MeshBasicMaterial({
      color: 0x28caff,
      transparent: true,
      opacity: 0.45
    })
  );

  orbitRing.rotation.x = 0.45;
  orbit.add(orbitRing);

  const satellite = createSatelliteFallback();
  satellite.scale.setScalar(0.45);
  orbit.add(satellite);

  objects.satelliteOrbit = orbit;
  objects.satellite = satellite;
}

function createRadarScene() {
  const view = createRenderer('radarScene', {
    x: 0,
    y: 0,
    z: 5
  });

  if (!view) return;

  views.radar = view;
  view.scene.background = new THREE.Color(0x00100b);

  const radarGroup = new THREE.Group();
  view.scene.add(radarGroup);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x19ff9b,
    transparent: true,
    opacity: 0.65
  });

  for (let i = 1; i <= 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(i * 0.48, 0.009, 8, 128),
      ringMaterial
    );

    radarGroup.add(ring);
  }

  const beam = new THREE.Group();
  radarGroup.add(beam);

  const beamLine = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.018),
    new THREE.MeshBasicMaterial({
      color: 0x50ffb0,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    })
  );

  beamLine.position.x = 1.2;
  beam.add(beamLine);

  const center = new THREE.Mesh(
    new THREE.CircleGeometry(0.055, 24),
    new THREE.MeshBasicMaterial({ color: 0x7dffcc })
  );

  radarGroup.add(center);

  objects.radarBeam = beam;
}

function createWingShape() {
  const shape = new THREE.Shape();

  shape.moveTo(-0.16, -0.42);
  shape.lineTo(-1.48, 0.52);
  shape.lineTo(-1.19, 0.96);
  shape.lineTo(-0.18, 0.42);
  shape.lineTo(0.18, 0.42);
  shape.lineTo(1.19, 0.96);
  shape.lineTo(1.48, 0.52);
  shape.lineTo(0.16, -0.42);
  shape.closePath();

  return shape;
}

function createTailWingShape() {
  const shape = new THREE.Shape();

  shape.moveTo(-0.1, -0.15);
  shape.lineTo(-0.72, 0.3);
  shape.lineTo(-0.58, 0.55);
  shape.lineTo(-0.12, 0.32);
  shape.lineTo(0.12, 0.32);
  shape.lineTo(0.58, 0.55);
  shape.lineTo(0.72, 0.3);
  shape.lineTo(0.1, -0.15);
  shape.closePath();

  return shape;
}

function createVerticalTail(side, material) {
  const shape = new THREE.Shape();

  shape.moveTo(0, 0);
  shape.lineTo(0.48, 0.12);
  shape.lineTo(0.39, 0.83);
  shape.lineTo(0.1, 0.67);
  shape.closePath();

  const geometry = new THREE.ShapeGeometry(shape);

  const fin = new THREE.Mesh(geometry, material);
  fin.position.set(side * 0.22, 0.12, 0.72);
  fin.scale.x = side;

  return fin;
}

function createGenericFighterJet() {
  const jet = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x66727d,
    metalness: 0.75,
    roughness: 0.3
  });

  const wingMaterial = new THREE.MeshStandardMaterial({
    color: 0x46535e,
    metalness: 0.7,
    roughness: 0.38,
    side: THREE.DoubleSide
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x111c28,
    metalness: 0.65,
    roughness: 0.28
  });

  const canopyMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0878a8,
    metalness: 0.65,
    roughness: 0.12,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1
  });

  const exhaustMaterial = new THREE.MeshStandardMaterial({
    color: 0x202a32,
    metalness: 0.9,
    roughness: 0.22
  });

  // Main fuselage
  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.25, 2.05, 24),
    bodyMaterial
  );

  fuselage.rotation.x = -Math.PI / 2;
  jet.add(fuselage);

  // Pointed nose
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.72, 24),
    bodyMaterial
  );

  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -1.35;
  jet.add(nose);

  // Cockpit canopy
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    canopyMaterial
  );

  canopy.scale.set(0.205, 0.145, 0.43);
  canopy.position.set(0, 0.2, -0.42);
  jet.add(canopy);

  // Main swept wings
  const wingGeometry = new THREE.ExtrudeGeometry(
    createWingShape(),
    {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.025,
      bevelThickness: 0.02
    }
  );

  const wings = new THREE.Mesh(wingGeometry, wingMaterial);
  wings.rotation.x = Math.PI / 2;
  wings.position.y = -0.025;
  jet.add(wings);

  // Rear horizontal stabilizers
  const tailGeometry = new THREE.ExtrudeGeometry(
    createTailWingShape(),
    {
      depth: 0.045,
      bevelEnabled: false
    }
  );

  const tailWings = new THREE.Mesh(tailGeometry, wingMaterial);
  tailWings.rotation.x = Math.PI / 2;
  tailWings.position.z = 0.78;
  tailWings.position.y = 0.02;
  jet.add(tailWings);

  // Twin vertical tail fins
  jet.add(createVerticalTail(-1, bodyMaterial));
  jet.add(createVerticalTail(1, bodyMaterial));

  // Twin engine exhausts
  for (const side of [-1, 1]) {
    const engine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.13, 0.48, 24),
      exhaustMaterial
    );

    engine.rotation.x = -Math.PI / 2;
    engine.position.set(side * 0.15, -0.04, 1.02);
    jet.add(engine);

    const exhaustRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.025, 10, 32),
      new THREE.MeshStandardMaterial({
        color: 0x9aa8b3,
        metalness: 0.95,
        roughness: 0.2
      })
    );

    exhaustRing.position.set(side * 0.15, -0.04, 1.27);
    jet.add(exhaustRing);
  }

  // Small underside details
  const belly = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.12, 0.72),
    darkMaterial
  );

  belly.position.set(0, -0.18, 0.25);
  jet.add(belly);

  jet.scale.setScalar(1.05);
  jet.rotation.y = -0.12;

  jet.traverse(function (part) {
    if (part.isMesh) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
  });

  return jet;
}

function createAircraftScene() {
  const view = createRenderer('aircraftScene', {
    x: 0,
    y: 1.6,
    z: 5.4
  });

  if (!view) return;

  views.aircraft = view;
  addLighting(view.scene);

  const aircraftGroup = new THREE.Group();
  view.scene.add(aircraftGroup);

  const aircraft = createGenericFighterJet();
  aircraftGroup.add(aircraft);

  createStarfield(THREE, view.scene);

  objects.aircraftGroup = aircraftGroup;
  objects.aircraft = aircraft;
}

function getModelObject(result) {
  if (result?.scene?.isObject3D) return result.scene;
  if (result?.isObject3D) return result;
  return null;
}

async function loadVisualAssets() {
  try {
    const textures = await loadEarthAssets();

    if (textures && objects.earth) {
      const surface = textures.surface || textures.day;

      if (surface) {
        surface.colorSpace = THREE.SRGBColorSpace;
        objects.earth.material.map = surface;
        objects.earth.material.color.set(0xffffff);
        objects.earth.material.needsUpdate = true;
      }

      if (textures.clouds && objects.clouds) {
        textures.clouds.colorSpace = THREE.SRGBColorSpace;
        objects.clouds.material.map = textures.clouds;
        objects.clouds.material.needsUpdate = true;
      }
    }
  } catch (error) {
    console.warn('Earth textures are not available yet:', error);
  }

  try {
    const result = await loadSatelliteAsset();
    const model = getModelObject(result);

    if (model && objects.satelliteOrbit) {
      const oldSatellite = objects.satellite;

      objects.satelliteOrbit.remove(oldSatellite);
      objects.satellite = model;
      model.scale.setScalar(0.45);
      objects.satelliteOrbit.add(model);
    }
  } catch (error) {
    console.warn('Satellite model is not available yet:', error);
  }
}

function resizeScenes() {
  Object.values(views).forEach(function (view) {
    if (!view || !view.container) return;

    const width = view.container.clientWidth;
    const height = view.container.clientHeight;

    if (width <= 0 || height <= 0) return;

    view.camera.aspect = width / height;
    view.camera.updateProjectionMatrix();
    view.renderer.setSize(width, height);
  });
}

function animate() {
  requestAnimationFrame(animate);

  const time = performance.now() * 0.001;

  if (objects.earthGroup) {
    objects.earthGroup.rotation.y += 0.0015 * (earthDirection || 1);
  }

  if (objects.clouds) {
    objects.clouds.rotation.y += 0.0019;
  }

  if (objects.satelliteOrbit) {
    satelliteAngle += 0.004;
    objects.satelliteOrbit.rotation.y = satelliteAngle;
    objects.satelliteOrbit.rotation.x = 0.45;
  }

  if (objects.satellite) {
    objects.satellite.rotation.y += 0.012;
    objects.satellite.rotation.z += 0.004;
  }

  if (objects.radarBeam) {
    objects.radarBeam.rotation.z -= 0.018;
  }

  if (objects.aircraft) {
    objects.aircraft.rotation.y += 0.003 * (aircraftDirection || 1);
    objects.aircraft.rotation.z = Math.sin(time * 0.7) * 0.015;
  }

  Object.values(views).forEach(function (view) {
    if (view && view.renderer) {
      view.renderer.render(view.scene, view.camera);
    }
  });
}

function setEarthDirection(direction) {
  if (direction === 'LEFT') {
    earthDirection = -1;
  } else if (direction === 'RIGHT') {
    earthDirection = 1;
  }
}

function centerEarth() {
  earthDirection = 0;

  if (objects.earthGroup) {
    objects.earthGroup.rotation.set(0, 0, 0);
  }
}

function setAircraftDirection(direction) {
  if (direction === 'LEFT') {
    aircraftDirection = -1;
  } else if (direction === 'RIGHT') {
    aircraftDirection = 1;
  }
}

function centerAircraft() {
  aircraftDirection = 0;
  aircraftZoom = 0;

  if (objects.aircraft) {
    objects.aircraft.rotation.set(0, -0.12, 0);
  }

  if (views.aircraft) {
    views.aircraft.camera.position.set(0, 1.6, 5.4);
    views.aircraft.camera.lookAt(0, 0, 0);
  }
}

function zoomAircraft(direction) {
  if (!views.aircraft) return;

  if (direction === 'IN') {
    aircraftZoom = Math.min(aircraftZoom + 0.4, 2.4);
  } else if (direction === 'OUT') {
    aircraftZoom = Math.max(aircraftZoom - 0.4, -2.0);
  }

  views.aircraft.camera.position.z = 5.4 - aircraftZoom;
  views.aircraft.camera.lookAt(0, 0, 0);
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
