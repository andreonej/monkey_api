const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fileManager = require('./services/fileManager');
const workspaceManager = require('./services/workspaceManager');
const httpEngine = require('./services/httpEngine');
const scriptRunner = require('./services/scriptRunner');
const importService = require('./services/importers/importService');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'MonkeyAPI',
    backgroundColor: '#0a0a0f',
    frame: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0a0a0f',
      symbolColor: '#a4b0be',
      height: 38,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  // Expose the main window globally for IPC log broadcasting
  global.mainWindow = mainWindow;

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    if (process.env.MONKEYAPI_OPEN_DEVTOOLS === '1') {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      require('fs').appendFileSync('renderer.log', `[${level}] ${message} (${sourceId}:${line})\n`);
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ── Theme IPC: update titlebar overlay colors on theme change ──
ipcMain.handle('window:setTheme', (_, theme) => {
  if (!mainWindow) return;
  if (theme === 'light') {
    mainWindow.setTitleBarOverlay({
      color: '#eeeef5',
      symbolColor: '#1a1a2e',
      height: 38,
    });
  } else {
    mainWindow.setTitleBarOverlay({
      color: '#0a0a0f',
      symbolColor: '#a4b0be',
      height: 38,
    });
  }
});

// ──────────────────────────────────────────────
// IPC Handlers — Window Controls
// ──────────────────────────────────────────────
ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.handle('window:close', () => mainWindow?.close());

// ──────────────────────────────────────────────
// IPC Handlers — Workspace Management
// ──────────────────────────────────────────────
ipcMain.handle('workspace:getAll', () => {
  return workspaceManager.getWorkspaces();
});

ipcMain.handle('workspace:create', async (_, { parentPath, name }) => {
  return workspaceManager.createWorkspace(parentPath, name);
});

ipcMain.handle('workspace:add', async (_, workspacePath) => {
  return workspaceManager.addWorkspace(workspacePath);
});

ipcMain.handle('workspace:remove', async (_, workspaceId) => {
  return workspaceManager.removeWorkspace(workspaceId);
});

ipcMain.handle('workspace:selectDirectory', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'createDirectory'],
    title: 'Select Workspace Directory',
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});

// ──────────────────────────────────────────────
// IPC Handlers — File System Operations
// ──────────────────────────────────────────────
ipcMain.handle('fs:readWorkspace', async (_, workspacePath) => {
  return fileManager.readWorkspace(workspacePath);
});

ipcMain.handle('fs:readProject', async (_, projectPath) => {
  return fileManager.readProject(projectPath);
});

ipcMain.handle('fs:readRequest', async (_, filePath) => {
  return fileManager.readRequest(filePath);
});

ipcMain.handle('fs:writeRequest', async (_, { filePath, data }) => {
  return fileManager.writeRequest(filePath, data);
});

ipcMain.handle('fs:deleteRequest', async (_, filePath) => {
  return fileManager.deleteRequest(filePath);
});

ipcMain.handle('fs:createProject', async (_, { workspacePath, name }) => {
  return fileManager.createProject(workspacePath, name);
});

ipcMain.handle('fs:createFolder', async (_, { parentPath, name }) => {
  return fileManager.createFolder(parentPath, name);
});

ipcMain.handle('fs:createRequest', async (_, { parentPath, name, method }) => {
  return fileManager.createRequest(parentPath, name, method);
});

ipcMain.handle('fs:renameItem', async (_, { oldPath, newName }) => {
  return fileManager.renameItem(oldPath, newName);
});

ipcMain.handle('fs:deleteItem', async (_, itemPath) => {
  return fileManager.deleteItem(itemPath);
});

ipcMain.handle('fs:updateProject', async (_, { projectPath, settings }) => {
  return fileManager.updateProject(projectPath, settings);
});

ipcMain.handle('fs:moveItem', async (_, { sourcePath, targetDir }) => {
  return fileManager.moveItem(sourcePath, targetDir);
});

// ──────────────────────────────────────────────
// IPC Handlers — Environment
// ──────────────────────────────────────────────
ipcMain.handle('env:getEnvironments', async (_, projectPath) => {
  return fileManager.getEnvironments(projectPath);
});

ipcMain.handle('env:saveEnvironment', async (_, { projectPath, environment }) => {
  return fileManager.saveEnvironment(projectPath, environment);
});

ipcMain.handle('env:deleteEnvironment', async (_, { projectPath, envName }) => {
  return fileManager.deleteEnvironment(projectPath, envName);
});

// ──────────────────────────────────────────────
// IPC Handlers — HTTP Engine
// ──────────────────────────────────────────────
ipcMain.handle('http:send', async (_, { request, variables }) => {
  return httpEngine.sendRequest(request, variables);
});

// ──────────────────────────────────────────────
// IPC Handlers — Script Runner
// ──────────────────────────────────────────────
ipcMain.handle('script:runPreRequest', async (_, { script, request, variables }) => {
  return scriptRunner.runPreRequest(script, request, variables);
});

ipcMain.handle('script:runPostResponse', async (_, { script, response, request, variables }) => {
  return scriptRunner.runPostResponse(script, response, request, variables);
});

// ──────────────────────────────────────────────
// IPC Handlers — Imports
// ──────────────────────────────────────────────
ipcMain.handle('import:preview', async (_, payload) => {
  return importService.preview(payload);
});

ipcMain.handle('import:commit', async (_, payload) => {
  return importService.commit(payload);
});

ipcMain.handle('import:cloneRequest', async (_, payload) => {
  return importService.cloneRequest(payload);
});

ipcMain.handle('import:selectFile', async (_, options) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    ...options
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('import:selectDirectory', async (_, options) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    ...options
  });
  return result.canceled ? null : result.filePaths[0];
});
