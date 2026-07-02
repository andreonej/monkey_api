const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCurl } = require('./curlImporter');

test('parseCurl imports a simple GET request', () => {
  const result = parseCurl('curl https://api.example.com/users?limit=10');

  assert.equal(result.method, 'GET');
  assert.equal(result.url, 'https://api.example.com/users?limit=10');
  assert.equal(result.query.limit, '10');
  assert.equal(result.body.type, 'none');
});

test('parseCurl imports JSON body, headers, and basic auth', () => {
  const result = parseCurl(
    'curl -X POST https://api.example.com/users -H "Content-Type: application/json" -H "X-Trace: abc" -u user:secret -d "{\\"name\\":\\"Ada\\"}"'
  );

  assert.equal(result.method, 'POST');
  assert.equal(result.headers['Content-Type'], 'application/json');
  assert.equal(result.headers['X-Trace'], 'abc');
  assert.deepEqual(result.auth, { type: 'basic', username: 'user', password: 'secret' });
  assert.equal(result.body.type, 'json');
  assert.equal(result.body.content, '{"name":"Ada"}');
});

test('parseCurl maps urlencoded bodies to the engine-supported type', () => {
  const result = parseCurl(
    'curl https://api.example.com/login -H "Content-Type: application/x-www-form-urlencoded" -d "email=a@example.com&password=secret"'
  );

  assert.equal(result.method, 'POST');
  assert.equal(result.body.type, 'urlencoded');
});

