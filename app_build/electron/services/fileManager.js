const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

/**
 * FileManager — Handles all filesystem operations for MonkeyAPI.
 * Reads/writes .monkey.json request files, projects, and environments.
 */

// ──────────────────────────────────────────────
// Request Operations
// ──────────────────────────────────────────────

/**
 * Read a workspace directory and return its metadata + project list
 */
function readWorkspace(workspacePath) {
  try {
    const metaPath = path.join(workspacePath, 'monkey-workspace.json');
    let meta = { name: path.basename(workspacePath), description: '', version: '1.0.0' };

    if (fs.existsSync(metaPath)) {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    }

    // Scan for projects (directories with monkey-project.json)
    const entries = fs.readdirSync(workspacePath, { withFileTypes: true });
    const projects = [];

    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        const projectMetaPath = path.join(workspacePath, entry.name, 'monkey-project.json');
        if (fs.existsSync(projectMetaPath)) {
          const projectMeta = JSON.parse(fs.readFileSync(projectMetaPath, 'utf-8'));
          projects.push({
            ...projectMeta,
            path: path.join(workspacePath, entry.name),
            dirName: entry.name,
          });
        }
      }
    }

    return {
      success: true,
      data: { ...meta, path: workspacePath, projects },
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Read a project directory and return its full tree of folders and requests
 */
function readProject(projectPath) {
  try {
    const metaPath = path.join(projectPath, 'monkey-project.json');
    let meta = { name: path.basename(projectPath), description: '', version: '1.0.0' };

    if (fs.existsSync(metaPath)) {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    }

    const tree = buildTree(projectPath);

    return {
      success: true,
      data: { ...meta, path: projectPath, tree },
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Recursively build a tree of folders and .monkey.json request files
 */
function buildTree(dirPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const items = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);

    // Skip hidden files/dirs and metadata files
    if (entry.name.startsWith('.') || entry.name === 'monkey-project.json' || entry.name === 'environments') {
      continue;
    }

    if (entry.isDirectory()) {
      items.push({
        id: fullPath,
        name: entry.name,
        type: 'folder',
        path: fullPath,
        children: buildTree(fullPath),
      });
    } else if (entry.name.endsWith('.monkey.json')) {
      try {
        const content = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
        items.push({
          id: fullPath,
          name: content.meta?.name || entry.name.replace('.monkey.json', ''),
          type: 'request',
          method: content.request?.method || 'GET',
          path: fullPath,
        });
      } catch {
        // Skip malformed files
      }
    }
  }

  // Sort: folders first, then by sequence or name
  items.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return items;
}

/**
 * Convert legacy object headers/params to array format
 */
function migrateObjectToArray(obj) {
  if (!obj) return [];
  if (Array.isArray(obj)) return obj; // Already an array
  
  return Object.entries(obj).map(([key, value]) => ({
    name: key,
    value: value,
    disabled: false
  }));
}

/**
 * Read a single .monkey.json request file
 */
function readRequest(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content);

    // Schema migration: convert headers and params to arrays if they are objects
    if (data.request) {
      if (!Array.isArray(data.request.headers)) {
        data.request.headers = migrateObjectToArray(data.request.headers);
      }
      if (data.request.params) {
        if (!Array.isArray(data.request.params.query)) {
          data.request.params.query = migrateObjectToArray(data.request.params.query);
        }
        if (!Array.isArray(data.request.params.path)) {
          data.request.params.path = migrateObjectToArray(data.request.params.path);
        }
      } else {
        data.request.params = { query: [], path: [] };
      }
    }

    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Write/update a .monkey.json request file
 */
function writeRequest(filePath, data) {
  try {
    if (!String(filePath || '').endsWith('.monkey.json')) {
      return { success: false, error: 'Request files must use the .monkey.json extension' };
    }

    // Ensure the updated timestamp is set
    if (data.meta) {
      data.meta.updated = new Date().toISOString();
    }

    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Delete a .monkey.json request file
 */
function deleteRequest(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ──────────────────────────────────────────────
// Project Operations
// ──────────────────────────────────────────────

/**
 * Create a new project inside a workspace
 */
function createProject(workspacePath, name) {
  try {
    const dirName = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const projectPath = path.join(workspacePath, dirName);

    if (fs.existsSync(projectPath)) {
      return { success: false, error: 'Project directory already exists' };
    }

    fs.mkdirSync(projectPath, { recursive: true });
    fs.mkdirSync(path.join(projectPath, 'environments'), { recursive: true });

    const projectMeta = {
      name,
      description: '',
      baseUrl: '',
      version: '1.0.0',
      activeEnvironment: 'local',
      created: new Date().toISOString(),
    };

    fs.writeFileSync(
      path.join(projectPath, 'monkey-project.json'),
      JSON.stringify(projectMeta, null, 2),
      'utf-8'
    );

    // Create default local environment
    const localEnv = {
      name: 'local',
      color: '#4ade80',
      variables: {
        BASE_URL: 'http://localhost:3000',
      },
    };

    fs.writeFileSync(
      path.join(projectPath, 'environments', 'local.env.json'),
      JSON.stringify(localEnv, null, 2),
      'utf-8'
    );

    return { success: true, data: { ...projectMeta, path: projectPath, dirName } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Create a new folder inside a project or another folder
 */
function createFolder(parentPath, name) {
  try {
    const dirName = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const folderPath = path.join(parentPath, dirName);

    if (fs.existsSync(folderPath)) {
      return { success: false, error: 'Folder already exists' };
    }

    fs.mkdirSync(folderPath, { recursive: true });
    return { success: true, data: { path: folderPath, name } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Create a new .monkey.json request file
 */
function createRequest(parentPath, name, method = 'GET') {
  try {
    const fileName = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '.monkey.json';
    const filePath = path.join(parentPath, fileName);

    if (fs.existsSync(filePath)) {
      return { success: false, error: 'Request file already exists' };
    }

    const requestData = {
      meta: {
        name,
        description: '',
        seq: 1,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
      },
      request: {
        method: method.toUpperCase(),
        url: '{{BASE_URL}}/',
        headers: [],
        params: { query: [], path: [] },
        auth: { type: 'none' },
        body: { type: 'none', content: '' },
      },
      scripts: {
        preRequest: '',
        postResponse: '',
      },
      tests: '',
    };

    fs.writeFileSync(filePath, JSON.stringify(requestData, null, 2), 'utf-8');
    return { success: true, data: { ...requestData, path: filePath } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Rename a file or folder
 */
function renameItem(oldPath, newName) {
  try {
    const parentDir = path.dirname(oldPath);
    const isDir = fs.statSync(oldPath).isDirectory();
    const newDirName = newName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    let newPath;
    if (isDir) {
      newPath = path.join(parentDir, newDirName);
    } else {
      newPath = path.join(parentDir, newDirName + '.monkey.json');
      // Also update the meta.name inside the file
      const content = JSON.parse(fs.readFileSync(oldPath, 'utf-8'));
      content.meta.name = newName;
      content.meta.updated = new Date().toISOString();
      fs.writeFileSync(oldPath, JSON.stringify(content, null, 2), 'utf-8');
    }

    fs.renameSync(oldPath, newPath);
    return { success: true, data: { path: newPath } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Delete a file or folder (recursive)
 */
function deleteItem(itemPath) {
  try {
    if (fs.existsSync(itemPath)) {
      const stat = fs.statSync(itemPath);
      if (stat.isDirectory()) {
        fs.rmSync(itemPath, { recursive: true, force: true });
      } else {
        fs.unlinkSync(itemPath);
      }
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ──────────────────────────────────────────────
// Environment Operations
// ──────────────────────────────────────────────

/**
 * Get all environments for a project
 */
function getEnvironments(projectPath) {
  try {
    const envDir = path.join(projectPath, 'environments');
    if (!fs.existsSync(envDir)) {
      return { success: true, data: [] };
    }

    const files = fs.readdirSync(envDir).filter((f) => f.endsWith('.env.json'));
    const environments = files.map((f) => {
      const content = JSON.parse(fs.readFileSync(path.join(envDir, f), 'utf-8'));
      return content;
    });

    return { success: true, data: environments };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Save/update an environment file
 */
function saveEnvironment(projectPath, environment) {
  try {
    const envDir = path.join(projectPath, 'environments');
    if (!fs.existsSync(envDir)) {
      fs.mkdirSync(envDir, { recursive: true });
    }

    const fileName = environment.name.toLowerCase().replace(/\s+/g, '-') + '.env.json';
    fs.writeFileSync(
      path.join(envDir, fileName),
      JSON.stringify(environment, null, 2),
      'utf-8'
    );

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Delete an environment file
 */
function deleteEnvironment(projectPath, envName) {
  try {
    const envDir = path.join(projectPath, 'environments');
    const fileName = envName.toLowerCase().replace(/\s+/g, '-') + '.env.json';
    const filePath = path.join(envDir, fileName);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Update project metadata (monkey-project.json)
 */
function updateProject(projectPath, settings) {
  try {
    const metaPath = path.join(projectPath, 'monkey-project.json');
    let meta = { name: path.basename(projectPath), description: '', baseUrl: '', version: '1.0.0', created: new Date().toISOString() };

    if (fs.existsSync(metaPath)) {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    }

    // Merge settings
    const updatedMeta = {
      ...meta,
      ...settings,
      updated: new Date().toISOString(),
    };

    fs.writeFileSync(metaPath, JSON.stringify(updatedMeta, null, 2), 'utf-8');
    return { success: true, data: updatedMeta };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Move a file or folder to a different directory
 */
function moveItem(sourcePath, targetDir) {
  try {
    const resolvedSource = path.resolve(sourcePath);
    let resolvedTarget = path.resolve(targetDir);

    if (!fs.existsSync(resolvedSource)) {
      return { success: false, error: 'Source item does not exist' };
    }

    let finalTargetDir = resolvedTarget;
    if (fs.existsSync(resolvedTarget)) {
      const targetStat = fs.statSync(resolvedTarget);
      if (!targetStat.isDirectory()) {
        finalTargetDir = path.dirname(resolvedTarget);
      }
    } else {
      return { success: false, error: 'Destination does not exist' };
    }

    const sourceStat = fs.statSync(resolvedSource);
    if (sourceStat.isDirectory()) {
      const relativeTarget = path.relative(resolvedSource, finalTargetDir);
      if (relativeTarget === '' || (!relativeTarget.startsWith('..') && !path.isAbsolute(relativeTarget))) {
        return { success: false, error: 'Cannot move a folder into itself or one of its children' };
      }
    }

    const baseName = path.basename(resolvedSource);
    const newPath = path.join(finalTargetDir, baseName);

    if (resolvedSource === newPath) {
      return { success: true, data: { path: newPath } };
    }

    if (fs.existsSync(newPath)) {
      return { success: false, error: `An item named "${baseName}" already exists in the destination` };
    }

    fs.renameSync(resolvedSource, newPath);
    return { success: true, data: { path: newPath } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  readWorkspace,
  readProject,
  readRequest,
  writeRequest,
  deleteRequest,
  createProject,
  createFolder,
  createRequest,
  renameItem,
  deleteItem,
  getEnvironments,
  saveEnvironment,
  deleteEnvironment,
  updateProject,
  moveItem,
};
