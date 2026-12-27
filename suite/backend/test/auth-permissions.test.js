import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/albi_hub_test';
process.env.JWT_ACCESS_SECRET ||= 'test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret-long-enough';
process.env.PROJECT_KEYS = 'frigo,regali,spese,pingpong,valigia,sanremo';

const { requireProjectAccess, requireProjectRole } = await import('../src/middleware/project-access.js');

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('un progetto sconosciuto restituisce 404', () => {
  const req = { params: { projectKey: 'inesistente' }, user: { role: 'user', allowedProjects: [] } };
  const res = responseRecorder();
  let called = false;
  requireProjectAccess(req, res, () => { called = true; });
  assert.equal(called, false);
  assert.equal(res.statusCode, 404);
});

test('un utente senza assegnazione non entra nel modulo', () => {
  const req = { params: { projectKey: 'frigo' }, user: { role: 'user', allowedProjects: [] } };
  const res = responseRecorder();
  requireProjectAccess(req, res, () => assert.fail('next non deve essere invocato'));
  assert.equal(res.statusCode, 403);
});

test('il ruolo progetto viene assegnato dopo il controllo modulo', () => {
  const req = {
    params: { projectKey: 'frigo' },
    user: { role: 'user', allowedProjects: ['frigo'], projectRoles: { frigo: 'viewer' } },
  };
  const res = responseRecorder();
  let called = false;
  requireProjectAccess(req, res, () => { called = true; });
  assert.equal(called, true);
  assert.equal(req.projectRole, 'viewer');
});

test('l’amministratore entra nel modulo ma riceve un ruolo esplicito', () => {
  const req = { params: { projectKey: 'frigo' }, user: { role: 'admin', allowedProjects: [] } };
  const res = responseRecorder();
  requireProjectAccess(req, res, () => {});
  assert.equal(req.projectRole, 'admin');
});

test('la gerarchia dei ruoli progetto blocca modifiche non autorizzate', () => {
  const req = { user: { role: 'user' }, projectRole: 'viewer' };
  const res = responseRecorder();
  requireProjectRole('editor')(req, res, () => assert.fail('next non deve essere invocato'));
  assert.equal(res.statusCode, 403);
});
