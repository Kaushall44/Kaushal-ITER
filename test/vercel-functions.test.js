const test = require('node:test');
const assert = require('node:assert/strict');
const ask = require('../api/ask');
const health = require('../api/health');

function createResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    }
  };
}

test('Vercel health function returns a successful response', () => {
  const response = createResponse();

  health({}, response);

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /Groq Backend Server is running/);
});

test('Vercel ask function reports a missing Groq key clearly', async () => {
  const originalKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  const response = createResponse();

  try {
    await ask({ method: 'GET', query: { q: 'test' } }, response);
    assert.equal(response.statusCode, 500);
    assert.equal(response.body, 'Error: GROQ_API_KEY not configured');
  } finally {
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
  }
});
