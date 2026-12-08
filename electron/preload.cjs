const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("botbook", {
  pickFolder: (defaultPath) =>
    ipcRenderer.invoke("botbook:pick-folder", defaultPath),
});
