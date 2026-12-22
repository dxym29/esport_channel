const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("studio", {
  getStatus: () => ipcRenderer.invoke("app:get-status"),
  listProjects: () => ipcRenderer.invoke("projects:list"),
  getProject: (id) => ipcRenderer.invoke("projects:get", id),
  createProject: (title) => ipcRenderer.invoke("projects:create", title),
  listSources: () => ipcRenderer.invoke("sources:list"),\n  collectSource: (id) => ipcRenderer.invoke("sources:collect", id),\n  listSourceItems: (id) => ipcRenderer.invoke("sources:items", id),
  openExternal: (url) => ipcRenderer.invoke("sources:open-external", url),
  saveSource: (source) => ipcRenderer.invoke("sources:save", source),
  deleteSource: (id) => ipcRenderer.invoke("sources:delete", id)
});
