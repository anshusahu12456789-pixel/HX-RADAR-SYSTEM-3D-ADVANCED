
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hxRadar', {
  listPorts: function () {
    return ipcRenderer.invoke('serial:list-ports');
  },

  connect: function (options) {
    return ipcRenderer.invoke('serial:connect', options);
  },

  disconnect: function () {
    return ipcRenderer.invoke('serial:disconnect');
  },

  sendCommand: function (command) {
    return ipcRenderer.invoke('serial:send', command);
  },

  onData: function (callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('Data listener must be a function.');
    }

    const listener = function (event, data) {
      callback(data);
    };

    ipcRenderer.on('serial:data', listener);

    return function () {
      ipcRenderer.removeListener('serial:data', listener);
    };
  },

  onStatus: function (callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('Status listener must be a function.');
    }

    const listener = function (event, status) {
      callback(status);
    };

    ipcRenderer.on('serial:status', listener);

    return function () {
      ipcRenderer.removeListener('serial:status', listener);
    };
  },

  onError: function (callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('Error listener must be a function.');
    }

    const listener = function (event, message) {
      callback(message);
    };

    ipcRenderer.on('serial:error', listener);

    return function () {
      ipcRenderer.removeListener('serial:error', listener);
    };
  }
});
  
