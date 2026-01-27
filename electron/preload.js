const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("docker", {
  start: () => ipcRenderer.invoke("docker:start"),
  stop: () => ipcRenderer.invoke("docker:stop"),
  status: () => ipcRenderer.invoke("docker:status"),
  statusAll: () => ipcRenderer.invoke("docker:statusAll"),
  update : () => ipcRenderer.invoke("docker:update"),

});


contextBridge.exposeInMainWorld("docker", {
  logs: (container) =>
    ipcRenderer.invoke("docker:logs", container),

  onLogs: (cb) =>
    ipcRenderer.on("docker:logs:data", (_, data) => cb(data)),
});
