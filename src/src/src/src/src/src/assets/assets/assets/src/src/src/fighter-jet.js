
import * as THREE from 'three';
import { load3DModel } from './model-loader.js';

export const FIGHTER_JET_ASSET =
  'assets/models/generic-fighter-jet.glb';

export async function loadFighterJet() {
  const result = await load3DModel(FIGHTER_JET_ASSET, {
    scale: 1,
    position: { x: 0, y: 0, z: 0 }
  });

  const aircraft = result?.scene?.isObject3D
    ? result.scene
    : result?.isObject3D
      ? result
      : null;

  if (!aircraft) {
    throw new Error('Fighter jet model could not be loaded.');
  }

  const bounds = new THREE.Box3().setFromObject(aircraft);
  const size = new THREE.Vector3();
  bounds.getSize(size);

  const largestDimension = Math.max(size.x, size.y, size.z);

  if (largestDimension > 0) {
    aircraft.scale.multiplyScalar(2.7 / largestDimension);
  }

  aircraft.position.set(0, 0, 0);

  aircraft.traverse(function (part) {
    if (part.isMesh) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
  });

  return aircraft;
}
  
