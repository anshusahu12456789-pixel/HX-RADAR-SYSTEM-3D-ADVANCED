
import { GLTFLoader } from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';

const gltfLoader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

export function load3DModel(path, options) {
  const settings = options || {};

  return new Promise(function (resolve, reject) {
    if (typeof path !== 'string' || !path.trim()) {
      reject(new Error('A valid 3D model path is required.'));
      return;
    }

    gltfLoader.load(
      path,
      function (gltf) {
        const model = gltf.scene;

        if (settings.scale) {
          model.scale.set(
            settings.scale,
            settings.scale,
            settings.scale
          );
        }

        if (settings.position) {
          model.position.set(
            settings.position.x || 0,
            settings.position.y || 0,
            settings.position.z || 0
          );
        }

        if (settings.rotation) {
          model.rotation.set(
            settings.rotation.x || 0,
            settings.rotation.y || 0,
            settings.rotation.z || 0
          );
        }

        model.traverse(function (child) {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        resolve({
          scene: model,
          animations: gltf.animations || [],
          cameras: gltf.cameras || []
        });
      },
      undefined,
      function (error) {
        reject(new Error('Unable to load 3D model "' + path + '": ' + error.message));
      }
    );
  });
}

export function loadEarthTexture(path) {
  return new Promise(function (resolve, reject) {
    if (typeof path !== 'string' || !path.trim()) {
      reject(new Error('A valid Earth texture path is required.'));
      return;
    }

    textureLoader.load(
      path,
      function (texture) {
        texture.colorSpace = THREE.SRGBColorSpace;
        resolve(texture);
      },
      undefined,
      function (error) {
        reject(new Error('Unable to load Earth texture "' + path + '".'));
      }
    );
  });
}

export function loadEarthTextureSet(paths) {
  const textureNames = [
    'surface',
    'clouds',
    'night',
    'normal',
    'specular'
  ];

  const results = {};

  return Promise.all(
    textureNames.map(function (name) {
      const path = paths && paths[name];

      if (!path) {
        return Promise.resolve();
      }

      return loadEarthTexture(path).then(function (texture) {
        results[name] = texture;
      });
    })
  ).then(function () {
    return results;
  });
}

export function dispose3DModel(model) {
  if (!model) return;

  model.traverse(function (child) {
    if (!child.isMesh) return;

    if (child.geometry) {
      child.geometry.dispose();
    }

    if (child.material) {
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      materials.forEach(function (material) {
        Object.keys(material).forEach(function (key) {
          const value = material[key];

          if (value && value.isTexture) {
            value.dispose();
          }
        });

        material.dispose();
      });
    }
  });
}
  
