import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));

test('Vercel reads static destinations without evaluating environment variables', () => {
  assert.equal(existsSync(new URL('./vercel.mjs', import.meta.url)), false);
  assert.equal(config.outputDirectory, 'dist/vercel');
  for (const rule of config.rewrites) assert.ok(typeof rule.destination === 'string' && rule.destination.length);
});

test('API and health go to Render before the fallback for Angular deep links', () => {
  assert.deepEqual(config.rewrites, [
    { source: '/api/:path*', destination: 'https://albi-suite-omcr.onrender.com/api/:path*' },
    { source: '/health', destination: 'https://albi-suite-omcr.onrender.com/health' },
    { source: '/nomi-cose-citta', destination: '/assets/ncc/index.html' },
    { source: '/(.*)', destination: '/index.html' },
  ]);
});
