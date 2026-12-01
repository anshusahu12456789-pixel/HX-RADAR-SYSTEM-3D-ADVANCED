
export function createStarfield(THREE, scene) {
  const count = 2400;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const radius = 35 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  const material = new THREE.PointsMaterial({
    color: 0x9edcff,
    size: 0.13,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true
  });

  const stars = new THREE.Points(geometry, material);
  scene.add(stars);

  return stars;
}

export function createAtmosphereGlow(THREE, earth, radius = 1.035) {
  const geometry = new THREE.SphereGeometry(radius, 64, 64);

  const material = new THREE.MeshBasicMaterial({
    color: 0x24aaff,
    transparent: true,
    opacity: 0.16,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const glow = new THREE.Mesh(geometry, material);
  earth.add(glow);

  return glow;
}

export function createSpaceDust(THREE, scene) {
  const count = 500;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 45;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 45;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 45;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  const material = new THREE.PointsMaterial({
    color: 0x42ffb0,
    size: 0.035,
    transparent: true,
    opacity: 0.35
  });

  const dust = new THREE.Points(geometry, material);
  scene.add(dust);

  return dust;
}
  
