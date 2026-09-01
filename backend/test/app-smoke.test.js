import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/albi_hub_test';
process.env.JWT_ACCESS_SECRET ||= 'test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret-long-enough';
process.env.PROJECT_KEYS = 'frigo,regali,spese,pingpong,valigia,sanremo';

const { buildApp } = await import('../src/app.js');

test('l’applicazione Express risponde agli endpoint pubblici di base', async (t) => {
  const server = buildApp().listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const health = await fetch(`${baseUrl}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });

  const projects = await fetch(`${baseUrl}/api/projects`);
  assert.equal(projects.status, 200);
  assert.deepEqual((await projects.json()).projects, ['frigo', 'regali', 'spese', 'pingpong', 'valigia', 'sanremo']);
});
