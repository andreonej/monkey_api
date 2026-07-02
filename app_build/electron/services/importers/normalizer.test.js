const test = require('node:test');
const assert = require('node:assert/strict');
const { toMonkeyRequest } = require('./normalizer');

test('toMonkeyRequest converts legacy key-value objects to array schema', () => {
  const request = toMonkeyRequest({
    name: 'Example',
    method: 'post',
    url: 'https://api.example.com',
    headers: { Accept: 'application/json' },
    query: { q: 'test' },
    pathParams: { id: '123' },
    source: { type: 'curl', name: 'cURL', warnings: ['one warning'] },
  });

  assert.equal(request.request.method, 'POST');
  assert.deepEqual(request.request.headers, [
    { name: 'Accept', value: 'application/json', disabled: false },
  ]);
  assert.deepEqual(request.request.params.query, [
    { name: 'q', value: 'test', disabled: false },
  ]);
  assert.deepEqual(request.request.params.path, [
    { name: 'id', value: '123', disabled: false },
  ]);
  assert.equal(request.import.source, 'curl');
  assert.deepEqual(request.import.warnings, ['one warning']);
});

