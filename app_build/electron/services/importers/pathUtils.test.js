const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  slugifyName,
  getUniqueRequestPath,
  ensureInsideParent,
  sanitizeRelativeSegments,
} = require('./pathUtils');

test('slugifyName creates safe request filenames', () => {
  assert.equal(slugifyName('List Users!'), 'list-users');
  assert.equal(slugifyName('../'), 'imported-request');
});

test('getUniqueRequestPath avoids collisions inside parent', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'monkey-path-'));
  fs.writeFileSync(path.join(dir, 'list-users.monkey.json'), '{}');

  const result = getUniqueRequestPath(dir, 'List Users');

  assert.equal(path.basename(result), 'list-users-2.monkey.json');
  assert.equal(ensureInsideParent(dir, result), true);
});

test('sanitizeRelativeSegments rejects traversal and separators', () => {
  assert.deepEqual(sanitizeRelativeSegments(['Admin APIs']), ['admin-apis']);
  assert.throws(() => sanitizeRelativeSegments(['..']), /Invalid import folder path/);
  assert.throws(() => sanitizeRelativeSegments(['nested/folder']), /Invalid import folder path/);
});

