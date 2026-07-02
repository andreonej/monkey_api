const fs = require('fs');
const path = require('path');
const { parseCurl } = require('./curlImporter');
const { cloneRequest } = require('./cloneImporter');
const { parsePostman } = require('./postmanImporter');
const { parseInsomnia } = require('./insomniaImporter');
const { parseBruno } = require('./brunoImporter');
const { toMonkeyRequest, buildPreviewItem } = require('./normalizer');
const {
  getUniqueRequestPath,
  ensureDirectory,
  ensureInsideParent,
  sanitizeRelativeSegments,
} = require('./pathUtils');

function assertTargetDirectory(targetPath) {
  if (!targetPath) throw new Error('Target path is required');
  if (!fs.existsSync(targetPath)) throw new Error('Target path does not exist');
  if (!fs.statSync(targetPath).isDirectory()) throw new Error('Target path must be a directory');
}

function preview(payload) {
  try {
    const { type, input, targetPath, name } = payload || {};
    assertTargetDirectory(targetPath);

    let importedList = [];

    if (type === 'curl') {
      const imported = parseCurl(input);
      if (name?.trim()) imported.name = name.trim();
      importedList = [imported];
    } else if (type === 'file') {
      const { filePath } = input;
      if (!filePath || !fs.existsSync(filePath)) {
        throw new Error('File path is invalid or does not exist');
      }

      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        // Assume Bruno directory
        importedList = parseBruno(filePath);
      } else {
        const content = fs.readFileSync(filePath, 'utf-8');
        
        if (filePath.endsWith('.bru')) {
          importedList = parseBruno(filePath);
        } else if (filePath.endsWith('.json') || filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
          try {
            const parsed = JSON.parse(content); // Note: Simple JSON parse. We might need YAML library later.
            if (parsed.info && (parsed.info._postman_id || parsed.info.schema)) {
              importedList = parsePostman(filePath);
            } else if (parsed._type === 'export' && parsed.__export_format) {
              importedList = parseInsomnia(filePath);
            } else {
              throw new Error('JSON format not recognized (supported: Postman v2.1, Insomnia Export)');
            }
          } catch (e) {
            throw new Error('Failed to parse file: ' + e.message);
          }
        } else {
          throw new Error('Unsupported file extension.');
        }
      }
    } else {
      return { success: false, error: `Unsupported import type: ${type}` };
    }

    const items = importedList.map(imported => {
      const request = toMonkeyRequest(imported);
      
      // Determine folder path if the importer provided one
      let reqTargetPath = targetPath;
      if (imported.folderPath && imported.folderPath.length > 0) {
        const safeSegments = sanitizeRelativeSegments(imported.folderPath);
        reqTargetPath = path.join(targetPath, ...safeSegments);
        if (!ensureInsideParent(targetPath, reqTargetPath)) {
          throw new Error('Invalid import folder path');
        }
      }
      
      const targetFile = getUniqueRequestPath(reqTargetPath, request.meta.name);
      if (!ensureInsideParent(targetPath, targetFile)) {
        throw new Error('Invalid import target path');
      }
      return buildPreviewItem(request, targetFile, imported.source?.warnings || []);
    });

    return {
      success: true,
      data: {
        type,
        targetPath,
        items,
      },
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function commit(payload) {
  try {
    const previewResult = preview(payload);
    if (!previewResult.success) return previewResult;

    const { edits, targetPath } = payload || {};
    const written = [];
    
    for (let i = 0; i < previewResult.data.items.length; i++) {
      const item = previewResult.data.items[i];
      
      // Apply user edits if available
      if (edits && edits[i] && edits[i].trim()) {
        item.request.meta.name = edits[i].trim();
        // Re-calculate target file path based on new name
        const dir = path.dirname(item.targetPath);
        item.targetPath = getUniqueRequestPath(dir, item.request.meta.name);
      }

      const dir = path.dirname(item.targetPath);
      if (!ensureInsideParent(targetPath, dir)) {
        throw new Error('Invalid import target path');
      }
      ensureDirectory(dir);
      fs.writeFileSync(item.targetPath, JSON.stringify(item.request, null, 2), 'utf-8');
      
      written.push({
        path: item.targetPath,
        name: item.request.meta.name,
        method: item.request.request.method,
      });
    }

    return { success: true, data: { written } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function cloneExistingRequest(payload) {
  try {
    const { sourcePath, targetPath, name } = payload || {};
    assertTargetDirectory(targetPath);

    if (!sourcePath || !fs.existsSync(sourcePath)) {
      throw new Error('Source request does not exist');
    }

    const original = JSON.parse(fs.readFileSync(sourcePath, 'utf-8'));
    const cloned = cloneRequest(original, name?.trim());
    const filePath = getUniqueRequestPath(targetPath, cloned.meta.name);

    if (!ensureInsideParent(targetPath, filePath)) {
      throw new Error('Invalid clone target path');
    }

    fs.writeFileSync(filePath, JSON.stringify(cloned, null, 2), 'utf-8');

    return {
      success: true,
      data: {
        path: filePath,
        name: cloned.meta.name,
        method: cloned.request?.method || 'GET',
      },
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  preview,
  commit,
  cloneRequest: cloneExistingRequest,
};
