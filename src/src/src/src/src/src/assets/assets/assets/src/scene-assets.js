import {
  load3DModel,
  loadEarthTextureSet
} from './model-loader.js';

export const ASSET_PATHS = {
  earth: {
    surface: 'assets/textures/earth-day.jpg',
    clouds: 'assets/textures/earth-clouds.png',
    night: 'assets/textures/earth-night.jpg',
    normal: 'assets/textures/earth-normal.jpg',
    specular: 'assets/textures/earth-specular.jpg'
  },

  satellite: 'assets/models/satellite.glb',

  aircraft: 'assets/models/f16-fighting-falcon.glb'
};

export async function loadEarthAssets() {
  return await loadEarthTextureSet(ASSET_PATHS.earth);
}

export async function loadSatelliteAsset() {
  return await load3DModel(
    ASSET_PATHS.satellite,
    {
      scale: 0.35,
      position: {
        x: 2.2,
        y: 0.8,
        z: 0
      }
    }
  );
}

export async function loadAircraftAsset() {
  return await load3DModel(
    ASSET_PATHS.aircraft,
    {
      scale: 1,
      position: {
        x: 0,
        y: 0,
        z: 0
      }
    }
  );
}

export async function loadAllSceneAssets() {
  const results = {
    earthTextures: null,
    satellite: null,
    aircraft: null,
    errors: []
  };

  const tasks = [
    loadEarthAssets()
      .then(function (textures) {
        results.earthTextures = textures;
      })
      .catch(function (error) {
        results.errors.push({
          asset: 'Earth textures',
          message: error.message
        });
      }),

    loadSatelliteAsset()
      .then(function (model) {
        results.satellite = model;
      })
      .catch(function (error) {
        results.errors.push({
          asset: 'Satellite model',
          message: error.message
        });
      }),

    loadAircraftAsset()
      .then(function (model) {
        results.aircraft = model;
      })
      .catch(function (error) {
        results.errors.push({
          asset: 'F-16 Fighting Falcon model',
          message: error.message
        });
      })
  ];

  await Promise.all(tasks);

  return results;
}
