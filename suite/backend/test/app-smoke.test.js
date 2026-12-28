import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/albi_hub_test';
process.env.JWT_ACCESS_SECRET ||= 'test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret-long-enough';
process.env.CORS_ORIGIN = 'https://suite.example.org';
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

  const status = await fetch(baseUrl+'/api/status');
  assert.equal(status.status,503);
  assert.deepEqual(await status.json(), {server:true,database:false});
  assert.equal(status.headers.get('cache-control'),'private, no-store');

  const projects = await fetch(`${baseUrl}/api/projects`);
  assert.equal(projects.status, 200);
  assert.equal(projects.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual((await projects.json()).projects, ['frigo', 'regali', 'spese', 'pingpong', 'valigia', 'sanremo']);
});

test('Socket.IO accetta il frontend configurato e rifiuta origini estranee', async (t) => {
  const { initSocket } = await import('../src/socket.js');
  const app = buildApp();
  const server = app.listen(0, '127.0.0.1');
  const io = initSocket(server, app);
  t.after(() => io.close());
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/socket.io/?EIO=4&transport=polling';
  const request = origin => fetch(url, { headers: { origin } });
  const allowed = await request(process.env.CORS_ORIGIN);
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('access-control-allow-origin'), process.env.CORS_ORIGIN);
  assert.equal((await request('https://unrelated.example.org')).status, 403);
});
