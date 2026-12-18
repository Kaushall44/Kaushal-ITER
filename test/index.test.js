const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../index');

test('health endpoint responds successfully', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());

  await new Promise((resolve) => server.once('listening', resolve));
  const port = server.address().port;
  const response = await fetch(`http://127.0.0.1:${port}/`);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /Groq Backend Server/);
});

test('ask endpoint rejects a missing question', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());

  await new Promise((resolve) => server.once('listening', resolve));
  const port = server.address().port;
  const response = await fetch(`http://127.0.0.1:${port}/ask`);

  assert.equal(response.status, 400);
  assert.match(await response.text(), /Missing question parameter/);
});

