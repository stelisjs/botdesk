const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("botdesk", {
  pickFolder: (defaultPath) =>
    ipcRenderer.invoke("botdesk:pick-folder", defaultPath),
});
