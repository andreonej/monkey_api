const fs = require('fs');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');

/**
 * WorkspaceManager — Manages the registry of workspaces.
 * Workspaces are directories on disk; this service keeps track
 * of which directories the user has registered as workspaces.
 */

const CONFIG_DIR = path.join(os.homedir(), '.monkeyapi');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

/**
 * Ensure config directory and file exist
 */
function ensureConfig() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  if (!fs.existsSync(CONFIG_FILE)) {
    const defaultConfig = {
      workspaces: [],
      settings: {
        defaultWorkspacesDir: path.join(os.homedir(), 'monkey-workspaces'),
        theme: 'dark',
      },
    };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2), 'utf-8');
  }
}

/**
 * Read the config file
 */
function readConfig() {
  ensureConfig();
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
}

/**
 * Write the config file
 */
function writeConfig(config) {
  ensureConfig();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * Get all registered workspaces
 */
function getWorkspaces() {
  try {
    const config = readConfig();

    // Enrich with live metadata from disk
    const workspaces = config.workspaces.map((ws) => {
      const metaPath = path.join(ws.path, 'monkey-workspace.json');
      let meta = { name: ws.name || path.basename(ws.path) };

      if (fs.existsSync(metaPath)) {
        try {
          meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        } catch {
          // Use fallback
        }
      }

      return {
        ...ws,
        ...meta,
        exists: fs.existsSync(ws.path),
      };
    });

    return { success: true, data: workspaces };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Create a new workspace (directory + metadata files)
 */
function createWorkspace(parentPath, name) {
  try {
    const dirName = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const workspacePath = path.join(parentPath, dirName);

    if (fs.existsSync(workspacePath)) {
      return { success: false, error: 'Workspace directory already exists' };
    }

    // Create directory
    fs.mkdirSync(workspacePath, { recursive: true });

    // Create metadata
    const meta = {
      name,
      description: '',
      version: '1.0.0',
      created: new Date().toISOString(),
    };

    fs.writeFileSync(
      path.join(workspacePath, 'monkey-workspace.json'),
      JSON.stringify(meta, null, 2),
      'utf-8'
    );

    // Register in config
    const workspace = {
      id: uuidv4(),
      name,
      path: workspacePath,
      addedAt: new Date().toISOString(),
    };

    const config = readConfig();
    config.workspaces.push(workspace);
    writeConfig(config);

    return { success: true, data: { ...workspace, ...meta } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Add an existing directory as a workspace
 */
function addWorkspace(workspacePath) {
  try {
    if (!fs.existsSync(workspacePath)) {
      return { success: false, error: 'Directory does not exist' };
    }

    const config = readConfig();

    // Check if already registered
    if (config.workspaces.some((ws) => ws.path === workspacePath)) {
      return { success: false, error: 'Workspace already registered' };
    }

    // Read or create metadata
    const metaPath = path.join(workspacePath, 'monkey-workspace.json');
    let meta = { name: path.basename(workspacePath), description: '', version: '1.0.0' };

    if (fs.existsSync(metaPath)) {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    } else {
      meta.created = new Date().toISOString();
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    }

    const workspace = {
      id: uuidv4(),
      name: meta.name,
      path: workspacePath,
      addedAt: new Date().toISOString(),
    };

    config.workspaces.push(workspace);
    writeConfig(config);

    return { success: true, data: { ...workspace, ...meta } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Remove a workspace from the registry (does NOT delete files)
 */
function removeWorkspace(workspaceId) {
  try {
    const config = readConfig();
    config.workspaces = config.workspaces.filter((ws) => ws.id !== workspaceId);
    writeConfig(config);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  getWorkspaces,
  createWorkspace,
  addWorkspace,
  removeWorkspace,
};
