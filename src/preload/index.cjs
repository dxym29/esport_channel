const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("studio", {
  getStatus: () => ipcRenderer.invoke("app:get-status"),
  listProjects: () => ipcRenderer.invoke("projects:list"),
  getProject: (id) => ipcRenderer.invoke("projects:get", id),
  createProject: (title) => ipcRenderer.invoke("projects:create", title),
  listProjectStories: (id) => ipcRenderer.invoke("projects:stories", id),
  getProjectScript: (id) => ipcRenderer.invoke("projects:script:get", id),
  generateProjectScript: (id) => ipcRenderer.invoke("projects:script:generate", id),
  saveProjectScript: (payload) => ipcRenderer.invoke("projects:script:save", payload),
  generateProjectSubtitles: (payload) => ipcRenderer.invoke("projects:subtitles:generate", payload),
  saveProjectSubtitles: (payload) => ipcRenderer.invoke("projects:subtitles:save", payload),
  exportProjectSubtitles: (payload) => ipcRenderer.invoke("projects:subtitles:export", payload),
  createProjectFromStories: (payload) => ipcRenderer.invoke("projects:create-from-stories", payload),
  listSources: () => ipcRenderer.invoke("sources:list"),
  listStories: () => ipcRenderer.invoke("stories:list"),
  analyzeStories: () => ipcRenderer.invoke("stories:analyze"),
  researchStories: () => ipcRenderer.invoke("stories:research"),
  collectSource: (id) => ipcRenderer.invoke("sources:collect", id),
  listSourceItems: (id) => ipcRenderer.invoke("sources:items", id),
  openExternal: (url) => ipcRenderer.invoke("sources:open-external", url),
  saveSource: (source) => ipcRenderer.invoke("sources:save", source),
  deleteSource: (id) => ipcRenderer.invoke("sources:delete", id),
  getAutomationSettings: () => ipcRenderer.invoke("automation:get-settings"),
  saveAutomationSettings: (settings) => ipcRenderer.invoke("automation:save-settings", settings),
  runCollectionNow: () => ipcRenderer.invoke("automation:run-now")
});
