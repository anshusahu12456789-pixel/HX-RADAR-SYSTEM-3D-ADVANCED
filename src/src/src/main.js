
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { SerialPort } = require('serialport');

let mainWindow = null;
let serialConnection = null;
let receiveBuffer = '';

const allowedBaudRates = [
  9600,
  19200,
  38400,
  57600,
  115200
];

function sendStatus(connected, message) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  mainWindow.webContents.send('serial:status', {
    connected: connected,
    message: message
  });
}

function sendError(message) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  mainWindow.webContents.send('serial:error', String(message));
}

function sendData(data) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  mainWindow.webContents.send('serial:data', data);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#020a08',
    title: 'HX RADAR SYSTEM 3D',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

async function listPorts() {
  const ports = await SerialPort.list();

  return ports.map(function (port) {
    return {
      path: port.path,
      manufacturer: port.manufacturer || 'Unknown device'
    };
  });
}

async function connectSerial(options) {
  if (serialConnection && serialConnection.isOpen) {
    throw new Error('A serial connection is already open.');
  }

  if (!options || typeof options.path !== 'string') {
    throw new Error('Invalid COM port selection.');
  }

  const baudRate = Number(options.baudRate);

  if (!allowedBaudRates.includes(baudRate)) {
    throw new Error('Unsupported baud rate.');
  }

  const availablePorts = await SerialPort.list();

  const selectedPort = availablePorts.find(function (port) {
    return port.path === options.path;
  });

  if (!selectedPort) {
    throw new Error('Selected COM port was not found.');
  }

  receiveBuffer = '';

  const port = new SerialPort({
    path: selectedPort.path,
    baudRate: baudRate,
    autoOpen: false
  });

  serialConnection = port;

  port.on('data', function (chunk) {
    receiveBuffer += chunk.toString('utf8');

    let newlineIndex = receiveBuffer.indexOf('\n');

    while (newlineIndex !== -1) {
      const line = receiveBuffer.slice(0, newlineIndex).trim();
      receiveBuffer = receiveBuffer.slice(newlineIndex + 1);

      if (line) {
        sendData(line);
      }

      newlineIndex = receiveBuffer.indexOf('\n');
    }

    if (receiveBuffer.length > 8192) {
      receiveBuffer = '';
      sendError('Serial receive buffer cleared because the line was too long.');
    }
  });

  port.on('error', function (error) {
    sendError(error.message);
  });

  port.on('close', function () {
    if (serialConnection === port) {
      serialConnection = null;
    }

    sendStatus(false, 'Serial connection closed.');
  });

  await new Promise(function (resolve, reject) {
    port.open(function (error) {
      if (error) {
        serialConnection = null;
        reject(error);
        return;
      }

      resolve();
    });
  });

  sendStatus(true, 'Connected to ' + selectedPort.path);

  return {
    port: selectedPort.path,
    baudRate: baudRate
  };
}

async function disconnectSerial() {
  if (!serialConnection) {
    return { disconnected: true };
  }

  const port = serialConnection;

  if (!port.isOpen) {
    serialConnection = null;
    return { disconnected: true };
  }

  await new Promise(function (resolve, reject) {
    port.close(function (error) {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  serialConnection = null;

  sendStatus(false, 'Serial connection disconnected.');

  return { disconnected: true };
}

async function writeSerial(command) {
  if (!serialConnection || !serialConnection.isOpen) {
    throw new Error('No hardware connection is open.');
  }

  if (typeof command !== 'string' || command.length === 0 || command.length > 80) {
    throw new Error('Invalid command.');
  }

  if (!/^[A-Z0-9_ -]+$/i.test(command)) {
    throw new Error('Command contains unsupported characters.');
  }

  await new Promise(function (resolve, reject) {
    serialConnection.write(command + '\n', function (error) {
      if (error) {
        reject(error);
        return;
      }

      serialConnection.drain(function (drainError) {
        if (drainError) {
          reject(drainError);
          return;
        }

        resolve();
      });
    });
  });

  return {
    sent: true,
    command: command
  };
}

ipcMain.handle('serial:list-ports', async function () {
  return await listPorts();
});

ipcMain.handle('serial:connect', async function (event, options) {
  return await connectSerial(options);
});

ipcMain.handle('serial:disconnect', async function () {
  return await disconnectSerial();
});

ipcMain.handle('serial:send', async function (event, command) {
  return await writeSerial(command);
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
  if (serialConnection && serialConnection.isOpen) {
    serialConnection.close();
  }
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
  
