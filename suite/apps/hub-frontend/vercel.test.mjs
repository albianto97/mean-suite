import test from 'node:test';
import assert from 'node:assert/strict';

test('Render receives API and health requests before the Angular fallback', async () => {
  process.env.ALBI_API_URL = 'https://example.onrender.com/';
  const { config } = await import('./vercel.mjs?valid');
  assert.deepEqual(config.rewrites, [
    { source: '/api/:path*', destination: 'https://example.onrender.com/api/:path*' },
    { source: '/health', destination: 'https://example.onrender.com/health' },
    { source: '/(.*)', destination: '/index.html' },
  ]);
});
test('Reject missing, insecure, credential-bearing or non-root addresses', async () => {
  for (const [i, url] of ['', 'http://example.org', 'https://user@example.org',
    'https://example.org/api', 'https://example.org?a=1'].entries()) {
    process.env.ALBI_API_URL = url;
    await assert.rejects(import('./vercel.mjs?invalid=' + i), /ALBI_API_URL/);
  }
});
