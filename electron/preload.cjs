const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('solomonDesktop', {
  isElectron: true,
  platform: process.platform,
});
