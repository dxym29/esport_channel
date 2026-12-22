const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("studio", {
  getStatus: () => ipcRenderer.invoke("app:get-status"),
  listProjects: () => ipcRenderer.invoke("projects:list"),
  createProject: (title) => ipcRenderer.invoke("projects:create", title)
});