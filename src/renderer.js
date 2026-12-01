
import { initAnalytics, updateAnalytics } from './analytics.js';
import { initScenes } from './scenes.js';

const $ = function (id) {
  return document.getElementById(id);
};

let connected = false;
let detectionCount = 0;
let removeDataListener = null;
let removeStatusListener = null;
let removeErrorListener = null;

function addLog(message, type) {
  const log = $('commandLog');
  if (!log) return;

  const entry = document.createElement('div');
  entry.className = 'log-entry';

  const time = document.createElement('span');
  time.className = 'log-time';
  time.textContent = new Date().toLocaleTimeString();

  const text = document.createElement('span');
  text.className = 'log-message';
  text.textContent = (type ? '[' + type + '] ' : '') + message;

  entry.append(time, text);
  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;

  while (log.children.length > 100) {
    log.removeChild(log.firstElementChild);
  }
}

function setConnectionState(state, message) {
  connected = state;

  $('connectButton').disabled = state;
  $('disconnectButton').disabled = !state;
  $('comPort').disabled = state;
  $('baudRate').disabled = state;

  $('connectionStatus').textContent = message;

  $('systemStatusText').textContent = state
    ? 'HARDWARE CONNECTED'
    : 'SYSTEM STANDBY';

  const indicator = $('systemStatusIndicator');
  indicator.style.background = state ? '#39ff88' : '#ffe45c';
  indicator.style.color = state ? '#39ff88' : '#ffe45c';

  if (!state) {
    $('dataSourceStatus').textContent = 'NO HARDWARE DATA';
  }
}

async function refreshPorts() {
  const select = $('comPort');
  const previousValue = select.value;

  select.innerHTML = '';

  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Select COM port';
  select.appendChild(defaultOption);

  if (!window.hxRadar) {
    addLog('Desktop serial interface is unavailable. Open the Electron application on a computer.', 'INFO');
    return;
  }

  try {
    const ports = await window.hxRadar.listPorts();

    ports.forEach(function (port) {
      const option = document.createElement('option');
      option.value = port.path;
      option.textContent = port.path + ' — ' + port.manufacturer;
      select.appendChild(option);
    });

    if (ports.some(function (port) {
      return port.path === previousValue;
    })) {
      select.value = previousValue;
    }

    addLog(ports.length + ' serial port(s) found.', 'INFO');
  } catch (error) {
    addLog(error.message, 'ERROR');
  }
}

async function connectHardware() {
  if (!window.hxRadar) {
    addLog('Serial connection requires the Electron desktop application.', 'ERROR');
    return;
  }

  const portPath = $('comPort').value;
  const baudRate = Number($('baudRate').value);

  if (!portPath) {
    addLog('Select a COM port before connecting.', 'WARNING');
    return;
  }

  $('connectButton').disabled = true;
  $('connectionStatus').textContent = 'CONNECTING...';

  try {
    const result = await window.hxRadar.connect({
      path: portPath,
      baudRate: baudRate
    });

    setConnectionState(true, 'CONNECTED: ' + result.port);
    addLog('Serial port opened at ' + result.baudRate + ' baud.', 'CONNECTION');
  } catch (error) {
    setConnectionState(false, 'CONNECTION FAILED');
    addLog(error.message, 'ERROR');
  } finally {
    $('connectButton').disabled = connected;
  }
}

async function disconnectHardware() {
  if (!window.hxRadar) return;

  try {
    await window.hxRadar.disconnect();
    setConnectionState(false, 'NOT CONNECTED');
    addLog('Serial connection closed.', 'CONNECTION');
  } catch (error) {
    addLog(error.message, 'ERROR');
  }
}

async function sendHardwareCommand(command) {
  if (!connected || !window.hxRadar) {
    addLog('Command not sent. Connect the hardware first: ' + command, 'WARNING');
    return;
  }

  try {
    const result = await window.hxRadar.sendCommand(command);

    if (result.sent) {
      addLog('Command transmitted: ' + command + '. Awaiting device response.', 'TX');
    }
  } catch (error) {
    addLog(error.message, 'ERROR');
  }
}

function handleIncomingData(rawData) {
  const lines = String(rawData).split(/\r?\n/);

  lines.forEach(function (line) {
    const message = line.trim();
    if (!message) return;

    addLog(message, 'RX');

    if (message.startsWith('ACK:')) {
      addLog('Device acknowledged ' + message.slice(4), 'DEVICE');
      return;
    }

    const values = {};

    message.split(',').forEach(function (part) {
      const separator = part.indexOf('=');
      if (separator < 1) return;

      const key = part.slice(0, separator).trim().toUpperCase();
      const value = Number(part.slice(separator + 1).trim());

      if (Number.isFinite(value)) {
        values[key] = value;
      }
    });

    const hasSensorData =
      Number.isFinite(values.D) ||
      Number.isFinite(values.A) ||
      Number.isFinite(values.S);

    if (!hasSensorData) return;

    $('dataSourceStatus').textContent = 'LIVE HARDWARE DATA';

    if (Number.isFinite(values.D)) {
      $('metricDistance').textContent = values.D.toFixed(1);
      $('radarDistance').textContent = values.D.toFixed(1) + ' m';
    }

    if (Number.isFinite(values.A)) {
      $('metricAngle').textContent = values.A.toFixed(1);
      $('radarAngle').textContent = values.A.toFixed(1) + '°';
    }

    if (Number.isFinite(values.S)) {
      $('metricSignal').textContent = values.S.toFixed(1);
    }

    if (values.DET === 1) {
      detectionCount += 1;
      $('metricDetections').textContent = String(detectionCount);
    }

    updateAnalytics(values);
  });
}

function setupSerialListeners() {
  if (!window.hxRadar) {
    addLog('Electron bridge unavailable. Hardware controls require the desktop app.', 'INFO');
    return;
  }

  removeDataListener = window.hxRadar.onData(handleIncomingData);

  removeStatusListener = window.hxRadar.onStatus(function (status) {
    setConnectionState(status.connected, status.message);

    if (status.message) {
      addLog(status.message, 'CONNECTION');
    }
  });

  removeErrorListener = window.hxRadar.onError(function (message) {
    addLog(message, 'SERIAL ERROR');
  });
}

function setupControls() {
  $('refreshPorts').addEventListener('click', refreshPorts);
  $('connectButton').addEventListener('click', connectHardware);
  $('disconnectButton').addEventListener('click', disconnectHardware);

  document.querySelectorAll('[data-command]').forEach(function (button) {
    button.addEventListener('click', function () {
      sendHardwareCommand(button.dataset.command);
    });
  });

  $('clearLog').addEventListener('click', function () {
    $('commandLog').replaceChildren();
    addLog('Command log cleared.', 'SYSTEM');
  });

  $('earthLeft').addEventListener('click', function () {
    window.hxScenes?.setEarthDirection(-1);
  });

  $('earthRight').addEventListener('click', function () {
    window.hxScenes?.setEarthDirection(1);
  });

  $('earthCenter').addEventListener('click', function () {
    window.hxScenes?.centerEarth();
  });

  $('aircraftLeft').addEventListener('click', function () {
    window.hxScenes?.setAircraftDirection(-1);
  });

  $('aircraftRight').addEventListener('click', function () {
    window.hxScenes?.setAircraftDirection(1);
  });

  $('aircraftCenter').addEventListener('click', function () {
    window.hxScenes?.centerAircraft();
  });

  $('aircraftZoomIn').addEventListener('click', function () {
    window.hxScenes?.zoomAircraft(-1);
  });

  $('aircraftZoomOut').addEventListener('click', function () {
    window.hxScenes?.zoomAircraft(1);
  });
}

function startClock() {
  function updateClock() {
    $('systemClock').textContent = new Date().toLocaleTimeString();
  }

  updateClock();
  setInterval(updateClock, 1000);
}

function startApplication() {
  setupSerialListeners();
  setupControls();
  startClock();

  initAnalytics();
  initScenes();

  refreshPorts();

  addLog('HX RADAR SYSTEM 3D interface initialised.', 'SYSTEM');
  addLog('Waiting for hardware connection and sensor data.', 'SYSTEM');
}

window.addEventListener('DOMContentLoaded', startApplication);

window.addEventListener('beforeunload', function () {
  removeDataListener?.();
  removeStatusListener?.();
  removeErrorListener?.();
});
  
