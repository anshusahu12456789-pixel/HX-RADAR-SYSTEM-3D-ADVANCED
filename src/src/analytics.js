
import Chart from 'chart.js/auto';

const charts = {};
const history = {
  distance: [],
  angle: [],
  signal: [],
  detection: []
};

const MAX_POINTS = 40;

function getTimeLabel() {
  return new Date().toLocaleTimeString();
}

function addPoint(key, value) {
  const labels = history[key];

  labels.push({
    time: getTimeLabel(),
    value: value
  });

  if (labels.length > MAX_POINTS) {
    labels.shift();
  }
}

function createChart(canvasId, label, color, key, unit) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  charts[key] = new Chart(canvas, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: label,
        data: [],
        borderColor: color,
        backgroundColor: color + '20',
        borderWidth: 2,
        pointRadius: 2,
        pointHoverRadius: 5,
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: {
        intersect: false,
        mode: 'index'
      },
      plugins: {
        legend: {
          labels: {
            color: '#e4ffed',
            font: {
              size: 10
            }
          }
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return label + ': ' + context.parsed.y + ' ' + unit;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: '#82a995',
            maxTicksLimit: 7,
            font: {
              size: 9
            }
          },
          grid: {
            color: 'rgba(57,255,136,0.08)'
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: '#82a995',
            font: {
              size: 9
            }
          },
          grid: {
            color: 'rgba(57,255,136,0.10)'
          },
          title: {
            display: true,
            text: unit,
            color: '#20e8ff'
          }
        }
      }
    }
  });
}

function refreshChart(key) {
  const chart = charts[key];
  if (!chart) return;

  const points = history[key];

  chart.data.labels = points.map(function (point) {
    return point.time;
  });

  chart.data.datasets[0].data = points.map(function (point) {
    return point.value;
  });

  chart.update('none');
}

export function initAnalytics() {
  createChart(
    'distanceChart',
    'Distance',
    '#39ff88',
    'distance',
    'm'
  );

  createChart(
    'angleChart',
    'Angle',
    '#20e8ff',
    'angle',
    'degrees'
  );

  createChart(
    'signalChart',
    'Signal Strength',
    '#ff9b45',
    'signal',
    '%'
  );

  createChart(
    'detectionChart',
    'Detection Events',
    '#ff4c58',
    'detection',
    'events'
  );

  const notice = document.getElementById('dataSourceStatus');

  if (notice) {
    notice.textContent = 'WAITING FOR REAL SENSOR DATA';
  }
}

export function updateAnalytics(values) {
  let changed = false;

  if (Number.isFinite(values.D)) {
    addPoint('distance', values.D);
    refreshChart('distance');
    changed = true;
  }

  if (Number.isFinite(values.A)) {
    addPoint('angle', values.A);
    refreshChart('angle');
    changed = true;
  }

  if (Number.isFinite(values.S)) {
    addPoint('signal', values.S);
    refreshChart('signal');
    changed = true;
  }

  if (values.DET === 1) {
    const previousCount = history.detection.length;
    addPoint('detection', previousCount + 1);
    refreshChart('detection');
    changed = true;
  }

  return changed;
}

export function clearAnalytics() {
  Object.keys(history).forEach(function (key) {
    history[key] = [];
    refreshChart(key);
  });
}
  
