const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { moveItem } = require('./fileManager');

test('moveItem moves a request file into an existing folder', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'monkey-move-'));
  const target = path.join(root, 'folder');
  fs.mkdirSync(target);
  const source = path.join(root, 'request.monkey.json');
  fs.writeFileSync(source, '{}');

  const result = moveItem(source, target);

  assert.equal(result.success, true);
  assert.equal(fs.existsSync(source), false);
  assert.equal(fs.existsSync(path.join(target, 'request.monkey.json')), true);
});

test('moveItem rejects moving a folder into one of its children', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'monkey-move-'));
  const source = path.join(root, 'folder');
  const child = path.join(source, 'child');
  fs.mkdirSync(child, { recursive: true });

  const result = moveItem(source, child);

  assert.equal(result.success, false);
  assert.match(result.error, /Cannot move a folder into itself/);
});

test('writeRequest rejects temporary ids instead of creating orphan files', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'monkey-write-'));
  const tempPath = path.join(root, 'new-123');
  const result = require('./fileManager').writeRequest(tempPath, {
    meta: { name: 'Temporary' },
    request: { method: 'GET', url: '' },
  });

  assert.equal(result.success, false);
  assert.equal(fs.existsSync(tempPath), false);
});
