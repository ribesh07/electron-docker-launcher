const { contextBridge, ipcRenderer } = require("electron");

// OPTIONAL: increase listener limit
ipcRenderer.setMaxListeners(20);

contextBridge.exposeInMainWorld("docker", {
  start: () => ipcRenderer.invoke("docker:start"),
  stop: () => ipcRenderer.invoke("docker:stop"),
  status: () => ipcRenderer.invoke("docker:status"),
  statusAll: () => ipcRenderer.invoke("docker:statusAll"),
  
  update: () => ipcRenderer.invoke("docker:update"),

  onUpdateLogs: (cb) =>
    ipcRenderer.on("docker:update:log", (_, data) => cb(data)),

  onUpdateDone: (cb) =>
    ipcRenderer.on("docker:update:done", (_, msg) => cb(msg)),
  
  logs: (container) => ipcRenderer.invoke("docker:logs", container),
   onLogs: (cb) => {
    const listener = (_, data) => cb(data);
    ipcRenderer.on("docker:logs:data", listener);

    // 🔥 return cleanup function
    return () => {
      ipcRenderer.removeListener("docker:logs:data", listener);
    };
  },
});
