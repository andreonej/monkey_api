const { contextBridge, ipcRenderer } = require('electron');

/**
 * MonkeyAPI Preload Bridge
 * Exposes a secure, typed API from the Main process to the Renderer.
 * All filesystem and HTTP operations go through this bridge.
 */
contextBridge.exposeInMainWorld('monkeyApi', {
  // ── Window Controls ──
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    setTheme: (theme) => ipcRenderer.invoke('window:setTheme', theme),
  },

  // ── Workspace Management ──
  workspace: {
    getAll: () => ipcRenderer.invoke('workspace:getAll'),
    create: (parentPath, name) => ipcRenderer.invoke('workspace:create', { parentPath, name }),
    add: (workspacePath) => ipcRenderer.invoke('workspace:add', workspacePath),
    remove: (workspaceId) => ipcRenderer.invoke('workspace:remove', workspaceId),
    selectDirectory: () => ipcRenderer.invoke('workspace:selectDirectory'),
  },

  // ── File System Operations ──
  fs: {
    readWorkspace: (workspacePath) => ipcRenderer.invoke('fs:readWorkspace', workspacePath),
    readProject: (projectPath) => ipcRenderer.invoke('fs:readProject', projectPath),
    readRequest: (filePath) => ipcRenderer.invoke('fs:readRequest', filePath),
    writeRequest: (filePath, data) => ipcRenderer.invoke('fs:writeRequest', { filePath, data }),
    deleteRequest: (filePath) => ipcRenderer.invoke('fs:deleteRequest', filePath),
    createProject: (workspacePath, name) => ipcRenderer.invoke('fs:createProject', { workspacePath, name }),
    createFolder: (parentPath, name) => ipcRenderer.invoke('fs:createFolder', { parentPath, name }),
    createRequest: (parentPath, name, method) => ipcRenderer.invoke('fs:createRequest', { parentPath, name, method }),
    renameItem: (oldPath, newName) => ipcRenderer.invoke('fs:renameItem', { oldPath, newName }),
    deleteItem: (itemPath) => ipcRenderer.invoke('fs:deleteItem', itemPath),
    updateProject: (projectPath, settings) => ipcRenderer.invoke('fs:updateProject', { projectPath, settings }),
    moveItem: (sourcePath, targetDir) => ipcRenderer.invoke('fs:moveItem', { sourcePath, targetDir }),
  },

  // ── Environment ──
  env: {
    getEnvironments: (projectPath) => ipcRenderer.invoke('env:getEnvironments', projectPath),
    saveEnvironment: (projectPath, environment) => ipcRenderer.invoke('env:saveEnvironment', { projectPath, environment }),
    deleteEnvironment: (projectPath, envName) => ipcRenderer.invoke('env:deleteEnvironment', { projectPath, envName }),
  },

  // ── HTTP Engine ──
  http: {
    send: (request, variables) => ipcRenderer.invoke('http:send', { request, variables }),
    onRequestResponseLog: (callback) => ipcRenderer.on('request-response-log', (_, log) => callback(log)),
  },
  // Alias for backward compatibility – allows window.monkeyApi.onRequestResponseLog usage.
  onRequestResponseLog: (callback) => ipcRenderer.on('request-response-log', (_, log) => callback(log)),

  // ── Script Runner ──
  script: {
    runPreRequest: (script, request, variables) => ipcRenderer.invoke('script:runPreRequest', { script, request, variables }),
    runPostResponse: (script, response, request, variables) => ipcRenderer.invoke('script:runPostResponse', { script, response, request, variables }),
  },

  // ── Imports ──
  import: {
    preview: (payload) => ipcRenderer.invoke('import:preview', payload),
    commit: (payload) => ipcRenderer.invoke('import:commit', payload),
    cloneRequest: (payload) => ipcRenderer.invoke('import:cloneRequest', payload),
    selectFile: (options) => ipcRenderer.invoke('import:selectFile', options),
    selectDirectory: (options) => ipcRenderer.invoke('import:selectDirectory', options),
  },
});
