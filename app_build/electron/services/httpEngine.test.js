const test = require('node:test');
const assert = require('node:assert/strict');
const {
  interpolate,
  resolveKVArray,
  buildBody,
  getContentTypeForBody,
} = require('./httpEngine');

test('interpolate replaces known variables and keeps missing ones', () => {
  assert.equal(interpolate('{{BASE_URL}}/users/{{ID}}/{{MISSING}}', {
    BASE_URL: 'https://api.example.com',
    ID: 42,
  }), 'https://api.example.com/users/42/{{MISSING}}');
});

test('resolveKVArray filters disabled entries and interpolates names and values', () => {
  const result = resolveKVArray([
    { name: 'Authorization', value: 'Bearer {{TOKEN}}', disabled: false },
    { name: 'X-Skip', value: '1', disabled: true },
  ], { TOKEN: 'abc' });

  assert.deepEqual(result, { Authorization: 'Bearer abc' });
});

test('buildBody and getContentTypeForBody support saved and UI body aliases', () => {
  assert.deepEqual(buildBody({ type: 'json', content: '{"ok":true}' }, {}), { ok: true });
  assert.equal(
    buildBody({ type: 'urlencoded', content: { email: '{{EMAIL}}' } }, { EMAIL: 'a@example.com' }),
    'email=a%40example.com'
  );
  // Test array parameters for urlencoded
  assert.equal(
    buildBody({ type: 'urlencoded', content: [
      { name: 'email', value: '{{EMAIL}}', disabled: false },
      { name: 'role', value: 'admin', disabled: true }
    ] }, { EMAIL: 'a@example.com' }),
    'email=a%40example.com'
  );
  // Test array parameters for form-data
  assert.deepEqual(
    buildBody({ type: 'form-data', content: [
      { name: 'username', value: '{{USER}}', disabled: false },
      { name: 'inactive', value: 'yes', disabled: true }
    ] }, { USER: 'bob' }),
    { username: 'bob' }
  );
  assert.equal(getContentTypeForBody({ type: 'form-data' }), 'multipart/form-data');
  assert.equal(getContentTypeForBody({ type: 'form' }), 'application/x-www-form-urlencoded');
});

