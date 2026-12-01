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
    return ipcRenderer.invoke('serial:send-command', command);
  },

  onData: function (callback) {
    if (typeof callback !== 'function') return function () {};

    const listener = function (_event, data) {
      callback(data);
    };

    ipcRenderer.on('serial:data', listener);

    return function () {
      ipcRenderer.removeListener('serial:data', listener);
    };
  },

  onStatus: function (callback) {
    if (typeof callback !== 'function') return function () {};

    const listener = function (_event, status) {
      callback(status);
    };

    ipcRenderer.on('serial:status', listener);

    return function () {
      ipcRenderer.removeListener('serial:status', listener);
    };
  },

  onError: function (callback) {
    if (typeof callback !== 'function') return function () {};

    const listener = function (_event, message) {
      callback(message);
    };

    ipcRenderer.on('serial:error', listener);

    return function () {
      ipcRenderer.removeListener('serial:error', listener);
    };
  }
});
