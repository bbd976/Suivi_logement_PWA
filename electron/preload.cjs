const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("appUpdates", {
  onAvailable: (callback) => {
    ipcRenderer.on("update-available", (_event, version) => {
      callback(version);
    });
  },
  openDownload: () => {
    ipcRenderer.send("open-update-download");
  },
});