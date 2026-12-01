
export function createProceduralEarthTextures(THREE) {
  const width = 2048;
  const height = 1024;

  function makeCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // Create the ocean surface
  const surfaceCanvas = makeCanvas();
  const surfaceContext = surfaceCanvas.getContext('2d');

  const oceanGradient = surfaceContext.createLinearGradient(
    0, 0, 0, height
  );

  oceanGradient.addColorStop(0, '#082c58');
  oceanGradient.addColorStop(0.5, '#0875ad');
  oceanGradient.addColorStop(1, '#062b59');

  surfaceContext.fillStyle = oceanGradient;
  surfaceContext.fillRect(0, 0, width, height);

  // Approximate continent outlines in normalized map coordinates
  const continents = [
    [
      [0.06,0.18],[0.12,0.12],[0.17,0.15],[0.19,0.23],
      [0.17,0.30],[0.19,0.37],[0.16,0.44],[0.14,0.52],
      [0.11,0.48],[0.10,0.39],[0.07,0.33]
    ],
    [
      [0.17,0.49],[0.22,0.51],[0.24,0.59],[0.22,0.69],
      [0.20,0.79],[0.17,0.89],[0.15,0.78],[0.16,0.65]
    ],
    [
      [0.36,0.18],[0.42,0.14],[0.48,0.17],[0.51,0.22],
      [0.56,0.20],[0.59,0.26],[0.57,0.32],[0.52,0.34],
      [0.49,0.40],[0.44,0.38],[0.41,0.33],[0.37,0.30]
    ],
    [
      [0.43,0.39],[0.49,0.38],[0.53,0.43],[0.54,0.52],
      [0.51,0.63],[0.49,0.74],[0.46,0.83],[0.43,0.73],
      [0.41,0.61],[0.40,0.50]
    ],
    [
      [0.55,0.30],[0.61,0.27],[0.66,0.30],[0.68,0.36],
      [0.65,0.41],[0.62,0.43],[0.59,0.39]
    ],
    [
      [0.65,0.39],[0.72,0.36],[0.78,0.39],[0.83,0.36],
      [0.89,0.41],[0.91,0.48],[0.87,0.55],[0.81,0.56],
      [0.77,0.51],[0.72,0.53],[0.68,0.48]
    ],
    [
      [0.75,0.56],[0.80,0.57],[0.83,0.63],[0.82,0.72],
      [0.79,0.78],[0.76,0.70]
    ],
    [
      [0.89,0.76],[0.94,0.74],[0.96,0.79],[0.93,0.84],
      [0.90,0.82]
    ]
  ];

  const landGradient = surfaceContext.createLinearGradient(
    0, 100, width, height
  );

  landGradient.addColorStop(0, '#537b43');
  landGradient.addColorStop(0.35, '#8b9b55');
  landGradient.addColorStop(0.7, '#526d3c');
  landGradient.addColorStop(1, '#a18b58');

  surfaceContext.fillStyle = landGradient;
  surfaceContext.strokeStyle = '#b4bd79';
  surfaceContext.lineWidth = 3;

  continents.forEach(function (points) {
    surfaceContext.beginPath();

    points.forEach(function (point, index) {
      const x = point[0] * width;
      const y = point[1] * height;

      if (index === 0) {
        surfaceContext.moveTo(x, y);
      } else {
        surfaceContext.lineTo(x, y);
      }
    });

    surfaceContext.closePath();
    surfaceContext.fill();
    surfaceContext.stroke();
  });

  // Add subtle terrain variation
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const radius = 2 + Math.random() * 12;

    surfaceContext.fillStyle =
      Math.random() > 0.5
        ? 'rgba(220,190,105,0.055)'
        : 'rgba(20,65,35,0.07)';

    surfaceContext.beginPath();
    surfaceContext.ellipse(
      x, y, radius * 1.8, radius, Math.random(), 0, Math.PI * 2
    );
    surfaceContext.fill();
  }

  // Create a separate transparent cloud texture
  const cloudCanvas = makeCanvas();
  const cloudContext = cloudCanvas.getContext('2d');

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const length = 15 + Math.random() * 100;
    const thickness = 3 + Math.random() * 12;

    cloudContext.save();
    cloudContext.translate(x, y);
    cloudContext.rotate((Math.random() - 0.5) * 0.8);

    cloudContext.fillStyle =
      `rgba(235,245,255,${0.025 + Math.random() * 0.075})`;

    cloudContext.beginPath();
    cloudContext.ellipse(
      0, 0, length, thickness, 0, 0, Math.PI * 2
    );
    cloudContext.fill();

    cloudContext.restore();
  }

  // Add larger soft cloud formations
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;

    cloudContext.fillStyle =
      `rgba(245,250,255,${0.025 + Math.random() * 0.045})`;

    cloudContext.beginPath();
    cloudContext.ellipse(
      x,
      y,
      25 + Math.random() * 65,
      8 + Math.random() * 20,
      Math.random(),
      0,
      Math.PI * 2
    );
    cloudContext.fill();
  }

  const surfaceTexture = new THREE.CanvasTexture(surfaceCanvas);
  surfaceTexture.colorSpace = THREE.SRGBColorSpace;
  surfaceTexture.anisotropy = 8;

  const cloudTexture = new THREE.CanvasTexture(cloudCanvas);
  cloudTexture.colorSpace = THREE.SRGBColorSpace;
  cloudTexture.anisotropy = 8;

  return {
    surface: surfaceTexture,
    clouds: cloudTexture
  };
      }
    
