const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { SerialPort } = require('serialport');

let mainWindow = null;
let serialPort = null;
let activePortPath = null;

const ALLOWED_BAUD_RATES = [9600, 19200, 38400, 57600, 115200];

const ALLOWED_COMMANDS = new Set([
  'STATUS',
  'LED_RED_ON',
  'LED_RED_OFF',
  'LED_GREEN_ON',
  'LED_GREEN_OFF',
  'LED_YELLOW_ON',
  'LED_YELLOW_OFF',
  'BUZZER_ON',
  'BUZZER_OFF',
  'SERVO_LEFT',
  'SERVO_RIGHT',
  'SERVO_CENTER',
  'SCAN_AUTO',
  'MODE_MANUAL',
  'STOP'
]);

function sendToRenderer(channel, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data);
  }
}

function sendConnectionStatus(connected, message) {
  sendToRenderer('serial:status', {
    connected: connected,
    message: message,
    port: activePortPath
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1500,
    height: 950,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#03100b',
    title: 'HX RADAR SYSTEM 3D',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

ipcMain.handle('serial:list-ports', async function () {
  try {
    const ports = await SerialPort.list();

    return ports.map(function (port) {
      return {
        path: port.path,
        manufacturer: port.manufacturer || 'Unknown device',
        vendorId: port.vendorId || '',
        productId: port.productId || ''
      };
    });
  } catch (error) {
    throw new Error('Could not list serial ports: ' + error.message);
  }
});

ipcMain.handle('serial:connect', async function (_event, options) {
  if (serialPort && serialPort.isOpen) {
    throw new Error('A serial connection is already open.');
  }

  if (!options || typeof options.path !== 'string') {
    throw new Error('Select a valid COM port.');
  }

  const baudRate = Number(options.baudRate);

  if (!ALLOWED_BAUD_RATES.includes(baudRate)) {
    throw new Error('Select a supported baud rate.');
  }

  const availablePorts = await SerialPort.list();
  const selectedPort = availablePorts.find(function (port) {
    return port.path === options.path;
  });

  if (!selectedPort) {
    throw new Error('The selected COM port is not available.');
  }

  const port = new SerialPort({
    path: selectedPort.path,
    baudRate: baudRate,
    autoOpen: false
  });

  serialPort = port;
  activePortPath = selectedPort.path;

  port.on('data', function (data) {
    sendToRenderer('serial:data', data.toString('utf8'));
  });

  port.on('error', function (error) {
    sendToRenderer('serial:error', error.message);
  });

  port.on('close', function () {
    if (serialPort === port) {
      serialPort = null;
      activePortPath = null;
    }

    sendConnectionStatus(false, 'Serial connection closed.');
  });

  return await new Promise(function (resolve, reject) {
    port.open(function (error) {
      if (error) {
        if (serialPort === port) {
          serialPort = null;
          activePortPath = null;
        }

        reject(new Error('Could not open serial port: ' + error.message));
        return;
      }

      sendConnectionStatus(true, 'Connected to ' + selectedPort.path);
      resolve({
        connected: true,
        port: selectedPort.path,
        baudRate: baudRate
      });
    });
  });
});

ipcMain.handle('serial:disconnect', async function () {
  if (!serialPort) {
    sendConnectionStatus(false, 'No serial connection is open.');
    return { connected: false };
  }

  const port = serialPort;

  if (!port.isOpen) {
    serialPort = null;
    activePortPath = null;
    sendConnectionStatus(false, 'Serial connection closed.');
    return { connected: false };
  }

  return await new Promise(function (resolve, reject) {
    port.close(function (error) {
      if (error) {
        reject(new Error('Could not close serial port: ' + error.message));
        return;
      }

      if (serialPort === port) {
        serialPort = null;
        activePortPath = null;
      }

      sendConnectionStatus(false, 'Disconnected.');
      resolve({ connected: false });
    });
  });
});

ipcMain.handle('serial:send-command', async function (_event, command) {
  if (typeof command !== 'string' || !ALLOWED_COMMANDS.has(command)) {
    throw new Error('This command is not allowed.');
  }

  if (!serialPort || !serialPort.isOpen) {
    throw new Error('Connect the HC-05 before sending commands.');
  }

  const port = serialPort;

  return await new Promise(function (resolve, reject) {
    port.write(command + '\n', function (writeError) {
      if (writeError) {
        reject(new Error('Command could not be sent: ' + writeError.message));
        return;
      }

      port.drain(function (drainError) {
        if (drainError) {
          reject(new Error('Command transmission failed: ' + drainError.message));
          return;
        }

        resolve({
          sent: true,
          command: command
        });
      });
    });
  });
});

app.whenReady().then(function () {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', function () {
  if (serialPort && serialPort.isOpen) {
    serialPort.close();
  }
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
