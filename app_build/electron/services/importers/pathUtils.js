const fs = require('fs');
const path = require('path');

function slugifyName(name, fallback = 'imported-request') {
  const slug = String(name || fallback)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return slug || fallback;
}

function ensureInsideParent(parentPath, targetPath) {
  const parent = path.resolve(parentPath);
  const target = path.resolve(targetPath);
  const relative = path.relative(parent, target);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function sanitizeRelativeSegments(segments = []) {
  if (!Array.isArray(segments)) return [];

  return segments.map((segment) => {
    const rawSegment = String(segment || '').trim();
    if (!rawSegment || rawSegment === '.' || rawSegment === '..') {
      throw new Error('Invalid import folder path');
    }

    if (path.isAbsolute(rawSegment) || rawSegment.includes('/') || rawSegment.includes('\\')) {
      throw new Error('Invalid import folder path');
    }

    return slugifyName(rawSegment, 'folder');
  });
}

function getUniqueRequestPath(parentPath, name) {
  const baseName = slugifyName(name);
  let filePath = path.join(parentPath, `${baseName}.monkey.json`);
  let counter = 2;

  while (fs.existsSync(filePath)) {
    filePath = path.join(parentPath, `${baseName}-${counter}.monkey.json`);
    counter += 1;
  }

  if (!ensureInsideParent(parentPath, filePath)) {
    throw new Error('Invalid request path');
  }

  return filePath;
}

function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

module.exports = {
  slugifyName,
  getUniqueRequestPath,
  ensureDirectory,
  ensureInsideParent,
  sanitizeRelativeSegments,
};
