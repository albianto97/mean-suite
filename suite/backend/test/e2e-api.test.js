import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';

const ALL_PROJECTS = ['frigo', 'regali', 'spese', 'pingpong', 'valigia', 'sanremo', 'appunti','tombola','serate','segnapunti'];
const mongo = await MongoMemoryServer.create({
  binary: { version: '7.0.24' },
  instance: { storageEngine: 'wiredTiger', args: ['--nounixsocket'] },
});

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = mongo.getUri('albi_hub_e2e');
process.env.JWT_ACCESS_SECRET = 'e2e-access-secret-long-enough-for-tests';
process.env.JWT_REFRESH_SECRET = 'e2e-refresh-secret-long-enough-for-tests';
process.env.PROJECT_KEYS = ALL_PROJECTS.join(',');
process.env.CORS_ORIGIN = 'http://localhost:4200';

const mongoose = (await import('mongoose')).default;
const { buildApp } = await import('../src/app.js');
const { User } = await import('../src/modules/shared/models/User.js');

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

async function request(baseUrl, path, { method = 'GET', token, headers = {}, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? bearer(token) : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let payload = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
  return { status: response.status, body: payload, headers: response.headers };
}

function expectStatus(result, expected, context) {
  assert.equal(result.status, expected, `${context}: ${JSON.stringify(result.body)}`);
  return result.body;
}

test('collaudo end-to-end: tre profili, otto moduli e isolamento dati', async (t) => {
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: true });
  const server = buildApp().listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  });

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  assert.deepEqual(expectStatus(await request(baseUrl,'/api/status'),200,'database pronto'),{server:true,database:true});
  const accounts = {
    admin: { email: 'admin.e2e@albi.test', password: 'AdminE2E!123' },
    a: { email: 'utente.a@albi.test', password: 'UtenteAE2E!123' },
    b: { email: 'utente.b@albi.test', password: 'UtenteBE2E!123' },
  };

  for (const account of Object.values(accounts)) {
    const registered = await request(baseUrl, '/api/auth/register', { method: 'POST', body: account });
    const payload = expectStatus(registered, 200, `registrazione ${account.email}`);
    account.id = String(payload.id);
  }

  await User.findByIdAndUpdate(accounts.admin.id, { role: 'admin', allowedProjects: ALL_PROJECTS });

  for (const account of Object.values(accounts)) {
    const loggedIn = await request(baseUrl, '/api/auth/login', { method: 'POST', body: account });
    const payload = expectStatus(loggedIn, 200, `login ${account.email}`);
    account.token = payload.accessToken;
    account.cookie = loggedIn.headers.get('set-cookie');
    assert.match(account.cookie, /Expires=/i);
    assert.match(account.cookie, /HttpOnly/i);
  }

  expectStatus(
    await request(baseUrl, '/api/frigo/products', { token: accounts.a.token }),
    403,
    'utente senza modulo Frigo',
  );

  const adminChange = (path, body) => request(baseUrl, '/api/'+path, {
    method:'PATCH', token:accounts.admin.token, body
  });
  {
  const ask = () => request(baseUrl, '/api/access-requests', {
    method:'POST',token:accounts.b.token,body:{projectKey:'spese'}
  });
  const pending=expectStatus(await ask(),201,'richiesta iniziale').request;
  const reviewed=expectStatus(await adminChange('access-requests/'+pending._id+'/review',
    {status:'rejected',adminPassword:accounts.admin.password}),200,'rifiuto').request;
  assert.ok(Date.parse(reviewed.retryAt)>Date.now());
  assert.equal((await ask()).status,409);
  const notices=await request(baseUrl,'/api/notifications',{token:accounts.b.token});
  assert.ok(notices.body.notifications.some(n=>n.title==='Accesso rifiutato'&&n.meta.requestId===pending._id));
  const {retryDate}=await import('../src/modules/shared/routes/access-requests.routes.js');
  assert.equal(retryDate({status:'rejected',reviewedAt:'2028-01-31T12:00Z'}).toISOString(),'2028-02-29T12:00:00.000Z');
  await mongoose.connection.collection('access_requests').updateOne({_id:new mongoose.Types.ObjectId(pending._id)},
    {$set:{reviewedAt:new Date(Date.now()-33*86400000)}});
  assert.equal((await ask()).status,201);
  }
  const targetPath = 'admin/users/'+accounts.a.id;
  for (const [path, body] of [
    [targetPath+'/projects/spese',{access:null}], [targetPath+'/role',{role:'admin'}], [targetPath+'/projects',{allowedProjects:['frigo']}],
    [targetPath+'/project-roles',{projectRoles:{spese:'admin'}}],
    ['access-requests/'+accounts.a.id+'/review',{status:'approved'}]
  ]) assert.equal((await adminChange(path,body)).status,403);
  assert.equal((await adminChange(targetPath+'/role',{role:'admin', adminPassword:accounts.a.password})).status,403);
  assert.equal((await User.findById(accounts.a.id)).role,'user');
  assert.equal((await adminChange('admin/users/'+accounts.admin.id+'/role',
    {role:'user',adminPassword:accounts.admin.password})).status,409);
  const extra = await User.create({email:'extra@albi.test',passwordHash:'unused'});
  for(const role of ['admin','user']){
    const result = await adminChange('admin/users/'+extra.id+'/role',{role,adminPassword:accounts.admin.password});
    assert.equal(result.status,200);
    assert.equal(result.body.user.role,role);
    assert.ok(!result.body.user.passwordHash);
  }
  for(const access of ['viewer','manager',null]){
    const result = await adminChange('admin/users/'+extra.id+'/projects/spese',
      {access,adminPassword:accounts.admin.password});
    assert.equal(result.status,200);
    assert.equal(result.body.user.allowedProjects.includes('spese'),!!access);
    assert.equal(result.body.user.projectRoles?.spese,access??undefined);
  }
  await User.deleteOne({_id:extra.id});

  for (const account of [accounts.a, accounts.b]) {
    const assigned = await request(baseUrl, `/api/admin/users/${account.id}/project-roles`, {
      method: 'PATCH',
      token: accounts.admin.token,
      body: { adminPassword: accounts.admin.password, projectRoles: Object.fromEntries(ALL_PROJECTS.map((key) => [key, 'editor'])) },
    });
    expectStatus(assigned, 200, `assegnazione moduli ${account.email}`);
  }

  const {installCategories}=await import('../src/modules/projects/spese/defaults.js');
  const {deliverDue}=await import('../src/modules/projects/appunti.js');
  await installCategories();await installCategories();
  const legendCatalog=(await request(baseUrl,'/api/spese/legends',{token:accounts.a.token})).body.legends;
  assert.equal(legendCatalog.filter(x=>x.description==='Veterinario').length,1);
  assert.ok(legendCatalog.length>=140);
  const api=(path,user='a',method='GET',body)=>request(baseUrl,'/api/'+path,{token:accounts[user].token,method,body});
  assert.equal((await request(baseUrl,'/api/admin/users')).status,401);
  assert.equal((await api('admin/users','b')).status,403);
  assert.equal((await api('admin/users','admin')).status,200);
  assert.equal((await api('admin/users/'+accounts.b.id+'/project-roles','a','PATCH',{projectRoles:{spese:'admin'}})).status,403);

  {
    const play=(path,who='a',method='PATCH',body={})=>api('tombola/'+path,who,method,body);
    assert.equal((await play('cards/generate','a','POST')).status,201);
    const all=(await api('tombola/cards')).body.cards;
    assert.equal(all.length,500);
    for(const {rows} of all){
      assert.deepEqual(rows.map(r=>r.filter(Boolean).length),[5,5,5]);
      assert.equal(new Set(rows.flat().filter(Boolean)).size,15);
      for(let j=0;j<9;j++){
        const col=rows.map(r=>r[j]).filter(Boolean);
        assert.ok(col.length&&col.every((n,i)=>n>=1&&n<=90&&Math.min(8,Math.floor(n/10))===j&&(!i||n>col[i-1])));
      }
    }
    assert.equal((await play('cards/generate','b','POST',{replace:true})).status,403);
    const created=await play('games','a','POST',{name:'Natale'});
    const g='games/'+created.body.game._id+'/';
    assert.equal((await play('cards/generate','admin','POST',{replace:true})).status,409);
    for(const path of ['draw','undo','close'])assert.equal((await play(g+path,'b')).status,403);
    const nums=all[0].rows.flat().filter(Boolean);
    const draw=number=>play(g+'draw','a','PATCH',{number});
    assert.equal((await draw(91)).status,400);
    assert.deepEqual((await Promise.all([draw(nums[0]),draw(nums[0])])).map(r=>r.status).sort(),[200,409]);
    for(const n of nums.slice(1))assert.equal((await draw(n)).status,200);
    assert.equal((await api('tombola/cards/1','b')).body.analysis.lastWin,'tombola');
    assert.equal((await play(g+'undo')).body.game.drawnNumbers.length,14);
    assert.equal((await play(g+'close')).status,200);
  }
  {
   const act=(path,b={},who='a')=>api('family/'+path,who,'POST',b);
   const get=async who=>(await api('family',who)).body;
   assert.equal((await act('create',{name:'Casa'})).status,200);
   const invite=async apps=>{
    const i=await act('invite',{email:accounts.b.email,apps});
    assert.ok(i.body.qr.startsWith('data:image/png'));
    return {token:i.body.link.split('invito=')[1],confirm:true};
   };
   const bad=await invite(['agenda']);
   await act('cancel',{id:(await get('a')).invites[0].id});
   assert.equal((await act('join',bad,'b')).status,400);
   const link=await invite(['agenda','regali','valigia','sanremo']);
   assert.equal((await act('join',link,'admin')).status,400);
   assert.equal((await act('join',link,'b')).status,200);
   assert.equal((await act('join',link,'b')).status,400);
   const date=new Date().toISOString();
   for(const app of ['agenda','valigia','regali','appunti','frigo','spese','sanremo']){
    assert.equal((await act('add',{app,title:'Casa '+app,date,hidden:accounts.b.id,value:300,detail:'A,B,C'})).status,200);
   }
   const other=await get('b');
   assert.deepEqual(other.rows.map(r=>r.app),['agenda','valigia','sanremo']);
   assert.equal((await act('add',{app:'spese',title:'Prova',value:1},'b')).status,403);
   assert.equal((await act('check',{id:other.rows[1]._id,done:true},'b')).status,200);
   const lid=other.rows[2]._id;
   await act('vote',{id:lid,pick:'B'});
   assert.equal((await get('b')).rows[2].votes.length,0);
   await act('finish',{id:lid,pick:'B'});
   assert.equal((await get('b')).rows[2].votes.length,1);
   const cal=async()=> (await api('calendar/events','b')).body.events.filter(x=>x.projectKey==='famiglia');
   assert.deepEqual((await cal()).map(x=>x.title),['Casa agenda']);
   assert.equal((await get('admin')).rows,undefined);
   await act('remove',{uid:accounts.b.id});
   assert.equal((await get('b')).rows,undefined);
   assert.equal((await cal()).length,0);
   await act('close');
  }
  const due=new Date(Date.now()+3600000);
  const payload={title:'PrivatoXYZ',body:'Testo riservato',tag:'Casa',due:due.toISOString(),advance:15};
  const n=expectStatus(await api('appunti','a','POST',payload),201,'creazione appunto');
  const path='appunti/'+n._id;
  for(const other of ['b','admin']){
    assert.deepEqual((await api('appunti',other)).body,[]);
    assert.equal((await api(path,other,'PUT',n)).status,404);
    assert.equal((await api(path,other,'DELETE')).status,404);
    assert.equal((await api('search?q=PrivatoXYZ',other)).body.results.length,0);
    assert.equal((await api('calendar/events',other)).body.events.some(x=>x.title==='PrivatoXYZ'),false);
    assert.deepEqual((await api('backup/appunti',other)).body.data.notes,[]);
  }
  assert.equal((await api('calendar/events')).body.events.some(x=>x.title==='PrivatoXYZ'),true);
  assert.equal((await api('search?q=PrivatoXYZ')).body.results.length,1);
  const alerts=async(user='a')=>(await api('notifications',user)).body.notifications.filter(a=>a.projectKey==='appunti');
  await deliverDue(new Date(+due-16*60000));assert.equal((await alerts()).length,0);
  await Promise.all([deliverDue(new Date(+due-15*60000)),deliverDue(due)]);
  assert.equal((await alerts()).length,1);assert.equal((await alerts('b')).length,0);
  const done=expectStatus(await api(path,'a','PUT',{...n,done:true}),200,'completamento');
  await deliverDue(due);assert.equal((await alerts()).length,0);
  assert.equal((await api(path,'a','PUT',n)).status,409);
  expectStatus(await api(path,'a','PUT',{...done,done:false,due:new Date(Date.now()-10000).toISOString(),advance:0}),200,'riapertura');
  assert.equal((await alerts()).length,1);
  assert.equal((await api(path,'a','DELETE')).status,204);
  assert.equal((await alerts()).length,0);
  assert.equal((await api('appunti','a','POST',{title:'  '})).status,400);
  const refreshed = await request(baseUrl, '/api/auth/refresh', {
    method: 'POST',
    headers: { Cookie: accounts.admin.cookie },
  });
  assert.ok(expectStatus(refreshed, 200, 'refresh token').accessToken);

  // Frigo: privato, condivisione viewer/editor e amministratore senza bypass dati.
  const frigoCreated = expectStatus(await request(baseUrl, '/api/frigo/products', {
    method: 'POST',
    token: accounts.a.token,
    body: {
      name: 'Latte E2E', quantity: 2, minQuantity: 1, unit: 'l', category: 'Latticini',
      location: 'frigo', expiryDate: '2026-09-10', notes: 'Privato utente A',
    },
  }), 201, 'creazione prodotto Frigo').product;

  for (const [label, account] of [['utente B', accounts.b], ['amministratore', accounts.admin]]) {
    const list = expectStatus(await request(baseUrl, '/api/frigo/products', { token: account.token }), 200, `lista Frigo ${label}`);
    assert.equal(list.products.length, 0, `${label} non deve leggere il Frigo privato di A`);
  }

  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}/share`, {
    method: 'POST', token: accounts.a.token, body: { email: accounts.b.email, role: 'viewer' },
  }), 200, 'condivisione Frigo viewer');
  assert.equal(expectStatus(await request(baseUrl, '/api/frigo/products', { token: accounts.b.token }), 200, 'Frigo condiviso').products.length, 1);
  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}`, {
    method: 'PATCH', token: accounts.b.token, body: { quantity: 3 },
  }), 404, 'viewer non modifica Frigo');
  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}/share`, {
    method: 'POST', token: accounts.a.token, body: { email: accounts.b.email, role: 'editor' },
  }), 200, 'condivisione Frigo editor');
  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}`, {
    method: 'PATCH', token: accounts.b.token, body: { quantity: 3 },
  }), 200, 'editor modifica Frigo');
  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}`, {
    method: 'DELETE', token: accounts.b.token,
  }), 404, 'editor non elimina Frigo altrui');
  assert.equal(expectStatus(await request(baseUrl, '/api/backup/frigo', { token: accounts.b.token }), 200, 'backup Frigo B').data.products.length, 0);
  const importedFrigo = expectStatus(await request(baseUrl, '/api/import/frigo/json', {
    method: 'POST', token: accounts.a.token,
    body: { rows: [{ name: 'Yogurt importato E2E', quantity: 4, expiryDate: '2026-09-12', category: 'Latticini' }] },
  }), 200, 'import JSON Frigo');
  assert.equal(importedFrigo.created.length, 1);
  assert.equal(expectStatus(await request(baseUrl, '/api/frigo/products', { token: accounts.b.token }), 200, 'import Frigo non condiviso').products.length, 1, 'il prodotto importato deve restare privato');
  assert.equal(expectStatus(await request(baseUrl, '/api/backup/frigo', { token: accounts.a.token }), 200, 'backup Frigo A').data.products.length, 2);

  // Spese: legenda globale, movimenti strettamente personali e ricerca privata.
  expectStatus(await request(baseUrl, '/api/spese/legends', {
    method: 'POST', token: accounts.admin.token,
    body: { description: 'Affitto E2E', category: 'Casa', priority: 'Primarie 🟢', color: '#22c55e' },
  }), 201, 'creazione legenda Spese');
  const movement = expectStatus(await request(baseUrl, '/api/spese/movements', {
    method: 'POST', token: accounts.a.token,
    body: { description: 'Affitto E2E', amount: 650, date: new Date().toISOString().slice(0,10), notes: 'Movimento privato A' },
  }), 201, 'creazione movimento Spese').movement;
  assert.ok(movement._id);
  for (const [label, account] of [['utente B', accounts.b], ['amministratore', accounts.admin]]) {
    const list = expectStatus(await request(baseUrl, '/api/spese/movements', { token: account.token }), 200, `movimenti ${label}`);
    assert.equal(list.movements.length, 0, `${label} non deve leggere le Spese di A`);
    const search = expectStatus(await request(baseUrl, '/api/search?q=Affitto%20E2E', { token: account.token }), 200, `ricerca ${label}`);
    assert.equal(search.results.filter((item) => item.projectKey === 'spese').length, 0);
  }
  assert.equal(expectStatus(await request(baseUrl, '/api/search?q=Affitto%20E2E', { token: accounts.a.token }), 200, 'ricerca Spese A').results.filter((item) => item.projectKey === 'spese').length, 1);
  assert.equal(expectStatus(await request(baseUrl, '/api/backup/spese', { token: accounts.a.token }), 200, 'backup Spese A').data.movements.length, 1);

  {
    const book='a'.repeat(24),key='lista:'+book+':'+crypto.randomUUID(),key2='lista:'+book+':'+crypto.randomUUID();
    const item={description:'Affitto E2E',amount:3,date:'2027-01-03',sourceKeys:[key]};
    const link=(who,body)=>api('spese/movements',who,'POST',body);
    const race=await Promise.all([link('a',item),link('a',item)]);
    assert.deepEqual(race.map(r=>r.status).sort(),[201,409]);
    assert.equal((await link('a',{...item,sourceKeys:[key2,key]})).status,409);
    assert.deepEqual((await api('spese/linked/'+book)).body.keys,[key]);
    assert.deepEqual((await api('spese/linked/'+book,'b')).body.keys,[]);
    const second=await link('b',item);assert.equal(second.status,201);
    await mongoose.connection.collection('spese_movements').deleteMany({sourceKeys:key});
    const monthly={description:'Affitto E2E',amount:25,dayOfMonth:2,sourceKey:'abbonamenti:'+book+':'+crypto.randomUUID()};
    assert.equal((await api('spese/recurring','a','POST',monthly)).status,201);
    assert.equal((await api('spese/recurring','a','POST',monthly)).status,409);
    const gen=()=>api('spese/recurring/generate','a','POST',{year:2027,month:3});
    assert.equal((await link('a',{...item,sourceKeys:[monthly.sourceKey+':2027-03']})).status,201);
    assert.equal((await gen()).body.created.length,0);
    await mongoose.connection.collection('spese_movements').deleteMany({sourceKeys:monthly.sourceKey+':2027-03'});
    await mongoose.connection.collection('spese_recurring').deleteMany({sourceKey:monthly.sourceKey});
  }
  // Valigia: privata, condivisione viewer/editor e gestione riservata al proprietario.
  const trip = expectStatus(await request(baseUrl, '/api/valigia/trips', {
    method: 'POST', token: accounts.a.token,
    body: {
      title: 'Viaggio E2E', destinationCity: '', startDate: '2026-09-20', days: 3,
      destinationType: 'citta', season: 'estate', tripType: 'vacanza', transport: 'treno',
      luggageType: 'zaino', accommodation: 'hotel', laundry: false, style: 'standard',
      activities: [], weather: { cold: false, rain: false, hot: true }, notes: 'Privato A',
    },
  }), 201, 'creazione viaggio Valigia').trip;
  for (const [label, account] of [['utente B', accounts.b], ['amministratore', accounts.admin]]) {
    const list = expectStatus(await request(baseUrl, '/api/valigia/trips', { token: account.token }), 200, `lista Valigia ${label}`);
    assert.equal(list.trips.length, 0, `${label} non deve leggere la Valigia privata di A`);
  }
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}/share`, {
    method: 'POST', token: accounts.a.token, body: { email: accounts.b.email, role: 'viewer' },
  }), 200, 'condivisione Valigia viewer');
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}`, { token: accounts.b.token }), 200, 'lettura Valigia condivisa');
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}`, {
    method: 'PUT', token: accounts.b.token, body: { notes: 'Tentativo viewer' },
  }), 404, 'viewer non modifica Valigia');
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}/share`, {
    method: 'POST', token: accounts.a.token, body: { email: accounts.b.email, role: 'editor' },
  }), 200, 'condivisione Valigia editor');
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}`, {
    method: 'PUT', token: accounts.b.token, body: { notes: 'Modifica editor B' },
  }), 200, 'editor modifica Valigia');
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}`, {
    method: 'DELETE', token: accounts.b.token,
  }), 404, 'editor non elimina Valigia altrui');

  // Regali: catalogo legacy e flusso eventi/liste avanzato.
  const legacyGift = expectStatus(await request(baseUrl, '/api/regali/products', {
    method: 'POST', token: accounts.admin.token,
    body: { name: 'Regalo catalogo E2E', description: 'Catalogo condiviso', stock: 2, link: '' },
  }), 201, 'creazione prodotto Regali legacy');
  assert.ok(legacyGift._id);
  assert.equal(expectStatus(await request(baseUrl, '/api/regali/products', { token: accounts.a.token }), 200, 'lettura catalogo Regali').products.length, 1);

  const giftEvent = expectStatus(await request(baseUrl, '/api/regali/advanced/events', {
    method: 'POST', token: accounts.a.token,
    body: { name: 'Compleanno E2E', date: new Date(Date.now()+30*86400000).toISOString().slice(0,10), notes: 'Evento futuro' },
  }), 201, 'creazione evento Regali').event;
  assert.ok(giftEvent._id);
  const wishedProduct = expectStatus(await request(baseUrl, '/api/regali/advanced/products', {
    method: 'POST', token: accounts.a.token,
    body: { name: 'Libro E2E', description: 'Desiderio A', price: 20, quantity: 1 },
  }), 201, 'creazione desiderio Regali').product;
  assert.equal(expectStatus(await request(baseUrl, '/api/regali/advanced/events', { token: accounts.b.token }), 200, 'eventi Regali B').events.length, 1);
  expectStatus(await request(baseUrl, `/api/regali/advanced/products/${wishedProduct._id}/reserve`, {
    method: 'POST', token: accounts.b.token, body: { quantity: 1 },
  }), 200, 'prenotazione regalo B');
  assert.equal(expectStatus(await request(baseUrl, '/api/regali/advanced/reservations', { token: accounts.b.token }), 200, 'prenotazioni B').reservations.length, 1);

  // Ping Pong: profili comunitari, ranking e registrazione partita.
  const playerA = expectStatus(await request(baseUrl, '/api/pingpong/players/me', { token: accounts.a.token }), 200, 'profilo Ping Pong A').player;
  const playerB = expectStatus(await request(baseUrl, '/api/pingpong/players/me', { token: accounts.b.token }), 200, 'profilo Ping Pong B').player;
  const match = expectStatus(await request(baseUrl, '/api/pingpong/matches/single', {
    method: 'POST', token: accounts.a.token,
    body: { player1Id: String(playerA._id), player2Id: String(playerB._id), sets: [{ p1: 11, p2: 5 }, { p1: 11, p2: 7 }], bestOf: 3, pointsToWin: 11 },
  }), 201, 'partita Ping Pong').match;
  assert.equal(match.winnerSide, 'side1');
  assert.equal(expectStatus(await request(baseUrl, '/api/pingpong/matches', { token: accounts.b.token }), 200, 'lista partite Ping Pong').matches.length, 1);
  assert.equal(legendCatalog.filter(x=>x.base).length,69);
  assert.equal(legendCatalog.length,146);
  assert.equal(new Set(legendCatalog.map(x=>x.category)).size,40);
  for(const [description,category,priority] of [['Cointestate','🙎‍♀️Cointestate','Contestate 🔵'],['PD','🌟 Extra','Secondarie 🟤'],['Ferramenta','🫙 Shopping casa','Secondarie 🟤'],['Mutuo','🏠 Casa','Primarie 🟢'],['Investimento','💶 Investimenti','Futuro🔴']]){
    assert.ok(legendCatalog.some(x=>x.description===description&&x.category===category&&x.priority===priority&&x.base));
  }
  for(const [description,amount] of [['Stipendio',1800],['Investimento',200],['Cointestate',120],['Mutuo',500],['PD',20]]){
   expectStatus(await api('spese/movements','b','POST',{description,amount,date:'2031-02-14'}),201,'classificazione '+description);
  }
  const totals=(await api('spese/dashboard?year=2031','b')).body.stats;
  assert.equal(totals.balance,960);
  const report=(await api('spese/summary?year=2031','b')).body;
  assert.equal(report.sections.find(x=>x.priority==='Contestate 🔵').total,120);
  assert.deepEqual(report.analysis.map(x=>x.label), ['Totale Guadagno','Totale Primarie','Totale Secondarie','Totale Contestate','Totale Spese','Totale Investimenti','Risparmio']);
  assert.equal(report.analysis.at(-1).total,1160);
  assert.equal((await api('spese/analysis/yearly?year=2031','b')).body.monthly[1].net,960);
  const wallets='/api/spese/wallets';
  const create=expectStatus(await request(baseUrl,wallets,{method:'POST',token:accounts.a.token,body:{name:'Casa',cash:50000}}),201,'apertura');
  let v=0;
  const change=async(user,body,status=200)=>{
    const data=expectStatus(await request(baseUrl,wallets+'/'+create._id,{method:'POST',token:accounts[user].token,body:{version:v,...body}}),status,body.kind);
    if(status===200)v=data.version;
    return data;
  };
  await change('b',{kind:'Uscita',label:'Test',amount:100},404);
  await change('a',{kind:'Condividi',email:accounts.b.email});
  await change('b',{kind:'Condividi',email:''},403);
  const buy=await change('b',{kind:'Investi',label:'Fondo',amount:20000});
  assert.equal(buy.cash,30000);
  assert.equal((await api('backup/spese','b')).body.data.wallets[0].cash,30000);
  await change('b',{kind:'Uscita',label:'Cane',amount:2000,category:'🐾 Animali'});
  const deposit=await change('a',{kind:'Entrata',label:'Rimborso',amount:2000});
  assert.equal(deposit.log.at(-2).category,'🐾 Animali');
  await change('a',{kind:'Uscita',label:'Spesa',amount:31000},400);
  await change('a',{kind:'Entrata',label:'Test',amount:1,version:0},409);
  const mark=await change('a',{kind:'Valuta',label:'Fondo',amount:24000});
  assert.equal(mark.positions[0].value,24000);
  const sell=await change('b',{kind:'Vendi',label:'Fondo',amount:23000});
  assert.equal(sell.realized,3000);assert.equal(sell.cash,53000);assert.equal(sell.positions.length,0);
  await change('a',{kind:'Condividi',email:''});
  assert.deepEqual((await api('backup/spese','b')).body.data.wallets,[]);
  assert.deepEqual((await request(baseUrl,wallets,{token:accounts.b.token})).body,[]);
  const {PingpongPlayer}=await import('../src/modules/projects/pingpong/models/pingpongPlayer.model.js');
  const [c,d]=await PingpongPlayer.create(['Carlo','Dario'].map(username=>({username,userId:new mongoose.Types.ObjectId()})));
  const double={team1PlayerIds:[playerA._id,c.id],team2PlayerIds:[playerB._id,d.id],bestOf:1,pointsToWin:11,sets:[{p1:13,p2:11}]};
  const play=async(body,status)=>expectStatus(await request(baseUrl,'/api/pingpong/matches/double',{method:'POST',token:accounts.a.token,body}),status,'2vs2');
  await play({...double,team2PlayerIds:[c.id,d.id]},400);
  await play({...double,sets:[{p1:14,p2:10}]},400);
  await play({...double,sets:[...double.sets,{p1:5,p2:11}]},400);
  await play(double,201);
  const ranks=async key=>(await request(baseUrl,'/api/pingpong/rankings/'+key,{token:accounts.b.token})).body.ranking;
  const pairs=await ranks('double-pairs');
  assert.equal(pairs.length,2);assert.equal(pairs[0].pair.stats.wins,1);
  assert.equal(pairs[0].pair.doubleRating,1016);assert.equal(pairs[1].pair.doubleRating,984);
  assert.equal((await ranks('best-double-players')).length,4);

  // Sanremo: configurazione admin, voto personale, ranking e previsione.
  expectStatus(await request(baseUrl, '/api/sanremo/admin/init-nights', { method: 'POST', token: accounts.admin.token, body: {} }), 200, 'inizializzazione Sanremo');
  const artist = expectStatus(await request(baseUrl, '/api/sanremo/admin/artists', {
    method: 'POST', token: accounts.admin.token,
    body: { name: 'Artista E2E', song: 'Canzone E2E', nights: [1], active: true, order: 1 },
  }), 201, 'creazione artista Sanremo').artist;
  expectStatus(await request(baseUrl, '/api/sanremo/admin/nights/1', {
    method: 'PATCH', token: accounts.admin.token,
    body: { status: 'open', rankingsVisible: true },
  }), 200, 'apertura serata Sanremo');
  for (const [account, value] of [[accounts.a, 8], [accounts.b, 9]]) {
    expectStatus(await request(baseUrl, '/api/sanremo/nights/1/votes', {
      method: 'POST', token: account.token,
      body: { artistId: String(artist._id), category: 'song', value },
    }), 200, `voto Sanremo ${account.email}`);
  }
  const ranking = expectStatus(await request(baseUrl, '/api/sanremo/rankings?night=1', { token: accounts.a.token }), 200, 'ranking Sanremo');
  assert.equal(ranking.ranking[0].voteCount, 2);
  assert.equal(ranking.personalRanking.length, 1, 'il ranking personale deve riconoscere l’ObjectId utente');
  expectStatus(await request(baseUrl, '/api/sanremo/predictions', {
    method: 'POST', token: accounts.a.token,
    body: { winnerArtistId: String(artist._id), top5: [String(artist._id)], notes: 'Previsione E2E' },
  }), 200, 'previsione Sanremo');
  const sanremoBackup = expectStatus(await request(baseUrl, '/api/backup/sanremo', { token: accounts.a.token }), 200, 'backup Sanremo');
  assert.equal(sanremoBackup.data.votes.length, 1);
  assert.ok(sanremoBackup.data.basicPrediction);

  // Funzioni condivise e revoca permessi con token già emesso.
  const calendarA = expectStatus(await request(baseUrl, '/api/calendar/events?from=2026-09-01&to=2026-12-31', { token: accounts.a.token }), 200, 'calendario A');
  assert.ok(calendarA.events.some((event) => event.projectKey === 'frigo'));
  assert.ok(calendarA.events.some((event) => event.projectKey === 'valigia'));
  const dashboardA = expectStatus(await request(baseUrl, '/api/dashboard/summary', { token: accounts.a.token }), 200, 'dashboard A');
  assert.ok(dashboardA.stats.frigo);
  assert.ok(dashboardA.stats.spese);

  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}/share/${accounts.b.id}`, {
    method: 'DELETE', token: accounts.a.token,
  }), 200, 'rimozione condivisione Frigo');
  assert.equal(expectStatus(await request(baseUrl, '/api/frigo/products', { token: accounts.b.token }), 200, 'Frigo B dopo rimozione condivisione').products.length, 0);
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}/share/${accounts.b.id}`, {
    method: 'DELETE', token: accounts.a.token,
  }), 200, 'rimozione condivisione Valigia');
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}`, { token: accounts.b.token }), 404, 'Valigia B dopo rimozione condivisione');
  // Collaudo dei flussi collaborativi e delle copie offline
  const post=async(path,body,code=200,who='a')=>expectStatus(await api(path,who,'POST',body),code,path);
  const party=await post('serate',{content:{name:'Cena',people:[],rows:[]}},201);
  await post('serate/'+party.id+'/access',{email:accounts.b.email,revision:1});
  assert.equal((await api('serate','b')).body[0].id,party.id);
  assert.equal(await mongoose.connection.db.collection('shared_notifications').countDocuments({'meta.route':'/serate?lista='+party.id}),1);
  assert.equal((await api('wellbeing/export','b')).body.collections.length,0);
  assert.ok((await api('wellbeing/export')).body.collections.some(c=>c.content.name==='Cena'));
  await post('wellbeing/removal',{confirm:'ELIMINA'});
  assert.equal((await api('wellbeing/removal','b')).body.queue.length,0);
  assert.equal((await api('wellbeing/removal','admin')).body.queue.length,1);
  await post('wellbeing/removal',{cancel:true});
  assert.equal((await api('wellbeing/removal','admin')).body.queue.length,0);
  const group=await post('regali/extra',{emails:[accounts.b.email],title:'Foto',total:1001},201);
  assert.deepEqual(group.parts.map(p=>p.share),[501,500]);
  assert.equal((await api('regali/extra','admin')).body.groups.length,0);
  assert.equal((await api('regali/extra/'+group._id,'b','PATCH',{userId:accounts.b.id,paid:true})).status,404);
  assert.equal((await api('regali/extra/'+group._id,'a','PATCH',{userId:accounts.b.id,paid:true})).body.parts[1].paid,true);
  await post('regali/extra/birthdays',{name:'Mia',date:'01-02',days:7},201);
  const {birthdays}=await import('../src/modules/projects/extras.js');
  const when=new Date('2030-12-30T12:00:00Z');
  await birthdays(when);await birthdays(when);
  assert.equal((await api('notifications')).body.notifications.filter(x=>x.title==='Compleanno · Mia').length,1);
  const l=await post('sanremo/extra',{name:'Prova',emails:[accounts.b.email],artists:['A','B','C','D']},201);
  const leaguePath='sanremo/extra/'+l._id;
  await post(leaguePath,{action:'pick',order:['A','B','C']});
  assert.deepEqual((await api('sanremo/extra','b')).body.leagues[0].picks[0].order,[]);
  await post(leaguePath,{action:'pick',order:['C','B','A']},200,'b');
  await post(leaguePath,{action:'simulate'},403,'b');
  await post(leaguePath,{action:'simulate'});
  assert.equal((await api('sanremo/extra','b')).body.leagues[0].result.length,3);
  assert.equal((await api('sanremo/extra','admin')).body.leagues.length,0);
  await post('frigo/extra/barcode',{name:'Latte',code:'8000000000002'});
  await post('frigo/extra/consume',{product:frigoCreated._id,qty:1});
  await post('frigo/extra/consume',{product:frigoCreated._id,qty:999},400);
  assert.equal((await api('frigo/extra')).body.history[0].qty,1);
  const fresh=(await api('valigia/trips/'+trip._id)).body.trip;
  const sync={id:fresh._id,updatedAt:fresh.updatedAt,checked:fresh.items.map(()=>true)};
  await post('valigia/extra/sync',sync,409,'b');
  assert.ok((await post('valigia/extra/sync',sync)).trip.items.every(x=>x.checked));
  await post('valigia/extra/sync',sync,409);
  const groupA=await post('family/create',{name:'Amici'});
  const groupB=await post('family/create',{name:'Casa'});
  const dataProfile={firstName:"Test",lastName:"",nickname:"Ale",image:"",birth:new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}),greetings:true,theme:"green",color:"#123456",revision:0};
  const savedProfile=await api("profile","a","PUT",dataProfile);
  assert.equal(savedProfile.body.profile?.revision,1,JSON.stringify(savedProfile.body));
  assert.equal((await api("profile","b")).body.profile,null);
  assert.equal((await api("profile","a","PUT",dataProfile)).status,409);
  assert.equal((await api("profile","a","PUT",{...dataProfile,revision:1})).body.profile.revision,2);
  assert.equal(await mongoose.connection.db.collection("shared_notifications").countDocuments({"meta.type":"birthday"}),1);
  assert.ok((await api("profile/summary")).body.groups.some(g=>g.name==="Amici"&&g.own));
  const prefs={quiet:true,start:22,end:7,evening:false,birthGroups:[groupA.group]};
  assert.equal((await api("wellbeing","a","PUT",prefs)).status,200);
  assert.equal((await api("wellbeing","b","PUT",prefs)).status,403);
  assert.equal((await api("wellbeing","a","PUT",{...prefs,end:22})).status,400);
  assert.equal((await api("wellbeing/export","b")).body.profile,null);
  assert.equal((await api("wellbeing/export")).body.profile.nickname,"Ale");
  const {quietAt,muted}=await import("../src/wellbeing.js");
  assert.equal((await api('wellbeing','a','PUT',{...prefs,quiet:false,mutedApps:['serate']})).status,200);
  assert.equal(await muted(accounts.a.id,'serate'),true);
  assert.equal(await muted(accounts.a.id,'frigo'),false);
  assert.equal(await muted(accounts.b.id,'serate'),false);
  assert.equal((await api('wellbeing','a','PUT',{...prefs,mutedApps:[]})).status,200);
  assert.equal(quietAt(prefs,new Date("2027-01-01T22:00Z")),true);
  assert.equal(quietAt(prefs,new Date("2027-01-01T06:00Z")),false);
  {
    const {familyBirthdays,evening}=await import('../src/wellbeing.js');
    const F=mongoose.model('Family');
    const member={sub:String(accounts.b.id)},from=new Date(Date.now()-86400000),to=new Date(Date.now()+86400000);
    assert.equal((await familyBirthdays(member,from,to)).length,0);
    await F.updateOne({_id:groupA.group},{$push:{members:{uid:member.sub,apps:['agenda']}}});
    const shared=await familyBirthdays(member,from,to);
    assert.equal(shared.length,1);assert.equal(shared[0].title,'Compleanno · Ale');
    await F.updateOne({_id:groupA.group},{$pull:{members:{uid:member.sub}}});
    assert.equal((await familyBirthdays(member,from,to)).length,0);
    const rule={...prefs,evening:true,birthGroups:[]};
    await api('wellbeing','a','PUT',rule);
    const testNow=new Date('2027-01-03T19:00:00Z');
    const testNote=await post('appunti',{title:'Prova serale',due:'2027-01-04T10:00:00.000Z'},201);
    await Promise.all([evening(testNow),evening(testNow)]);
    assert.equal(await mongoose.connection.db.collection('shared_notifications').countDocuments({'meta.type':'evening'}),1);
    await api('appunti/'+testNote._id,'a','DELETE');
    await api('wellbeing','a','PUT',{...rule,evening:false,quiet:false});
    assert.match((await post('assistant',{question:'Quanto ho speso a dicembre 2026?'})).answer,/dicembre 2026/);
  }
  await post('family/add',{group:groupA.group,app:'agenda',date:new Date().toISOString(),title:'Solo amici'});
  assert.equal((await api('family?group='+groupA.group)).body.rows.length,1);
  assert.equal((await api('family?group='+groupB.group)).body.rows.length,0);
  assert.equal((await api('family?group='+groupA.group,'b')).body.rows,undefined);
  await post('family/add',{app:'agenda',title:'Ambiguo'},400);
  const plan={id:trip._id,updatedAt:(await api('valigia/trips/'+trip._id)).body.trip.updatedAt,book:'',budget:100,stops:[{date:'2026-09-20',title:'Treno',notes:''}]};
  await post('valigia/extra/plan',plan,409,'b');
  assert.equal((await post('valigia/extra/plan',plan)).trip.plan.budget,100);
  await post('valigia/extra/plan',plan,409);
  const offline={offlineId:crypto.randomUUID(),owner:accounts.a.id,title:'Offline',body:'Una sola copia'};
  const a1=await post('appunti',offline,201);
  assert.equal((await post('appunti',offline,201))._id,a1._id);
  await post('appunti',offline,403,'b');
  assert.equal((await api('appunti/'+a1._id,'a','DELETE')).status,204);
  const deleted=(await api('trash')).body.items.find(i=>i.title==='Offline');
  assert.ok(deleted&&!deleted.snapshot);
  await post('trash/'+deleted._id+'/restore',{},404,'b');
  await post('trash/'+deleted._id+'/restore',{});
  assert.equal((await api('appunti')).body.find(n=>n._id===a1._id).body,offline.body);
  {
   const {OAuth2Client}=await import('google-auth-library');
   const scope='https://www.googleapis.com/auth/calendar.app.created';
   const old={...process.env};
   Object.assign(process.env,{PUBLIC_URL:'https://example.test',ALBI_GOOGLE_ENABLED:'true',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'fixture',MFA_KEY:'a'.repeat(64)});
   const start=await post('google-calendar/connect',{});
   const url=new URL(start.url);
   assert.equal(url.searchParams.get('redirect_uri'),'https://example.test/calendario');
   assert.ok(url.searchParams.get('scope').includes(scope));
   const hooks=[
     t.mock.method(OAuth2Client.prototype,'getToken',async()=>({tokens:{id_token:'test',scope,refresh_token:'token'}})),
     t.mock.method(OAuth2Client.prototype,'verifyIdToken',async()=>({getPayload:()=>({email_verified:true,email:accounts.a.email,sub:'one'})})),
     t.mock.method(OAuth2Client.prototype,'request',async o=>{
       if(o.url.endsWith('/calendars'))return {data:{id:'albi-calendar'}};
       assert.ok(o.url.includes('albi-calendar/events'));
       if(o.method==='PATCH'||o.method==='DELETE')assert.equal(o.headers['If-Match'],'"rev"');
       return {data:{items:[{id:'one',summary:'Prova',etag:'"rev"',start:{dateTime:'2027-01-02T10:00:00Z'},end:{dateTime:'2027-01-02T11:00:00Z'}}]}};
     })
   ];
   const cb={state:url.searchParams.get('state'),code:'test'};
   await post('google-calendar/callback',cb,400,'b');
   await post('google-calendar/callback',cb);
   await post('google-calendar/callback',cb,400);
   const times={start:'2027-01-02T10:00:00Z',end:'2027-01-02T11:00:00Z'};
   await post('google-calendar/save',{...times,title:'Prova'});
   const window={from:times.start,to:times.end};
   await post('google-calendar/list',window,409,'b');
   const [event]=(await post('google-calendar/list',window)).events;
   assert.equal(event.title,'Prova');
   const item={id:event.sourceId,etag:event.etag};
   await post('google-calendar/save',{...times,...item,title:'Nuovo'});
   await post('google-calendar/remove',item);
   await post('google-calendar/disconnect',{});
   await post('google-calendar/list',window,409);
   hooks.forEach(x=>x.mock.restore());
   for(const k of ['PUBLIC_URL','ALBI_GOOGLE_ENABLED','GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','MFA_KEY'])if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];
  }
  const recurring=await post('appunti',{title:'Prova ricorrente',repeat:'daily',due:'2026-03-03T08:30:00.000Z',tasks:[{text:'Fatto',checked:true}],files:[{name:'a.txt',data:'data:text/plain;base64,YQ=='}]},201);
  await deliverDue(new Date('2026-03-03T08:31:00Z'));
  const {Note,nextDue}=await import('../src/modules/projects/appunti.js');
  const beforeDST=new Date('2026-03-28T08:30:00Z');
  assert.equal(nextDue({due:beforeDST,advance:0,repeat:'daily'},beforeDST).toISOString(),'2026-03-29T07:30:00.000Z');
  assert.equal((await Note.findById(recurring._id)).due.toISOString(),'2026-03-04T08:30:00.000Z');
  assert.equal((await api('appunti','b')).body.length,0);
  const target=await change('a',{kind:'Obiettivo',name:'Viaggio',target:100000});
  assert.equal(target.goals[0].target,100000);
  assert.equal(target.log.at(-1).net,53000);
  assert.equal(target.log.find(e=>e.kind==='Uscita').split,1000);
  await post('pingpong/matches/single',{player1Id:playerA._id,player2Id:playerB._id,bestOf:1,sets:[{p1:6,p2:11}]},201);
  assert.equal((await api('pingpong/matches/'+match._id,'b','DELETE')).status,403);
  expectStatus(await api('pingpong/matches/'+match._id,'a','DELETE'),200,'annullamento');
  const seasonBoard=(await api('pingpong/seasons?type=single')).body;
  assert.equal(seasonBoard.rows[0].rating,1216);
  assert.equal(seasonBoard.rows[0].record,1);
  assert.equal(seasonBoard.groups[0].length,2);
  assert.ok(seasonBoard.groups[0].every(r=>r.played===1 && r.provisional));
  assert.equal(seasonBoard.groups[0].find(r=>r.wins===1).average,3);
  assert.equal((await api('pingpong/players/me','b')).body.player.singleRating,1216);
  const duoBoard=(await api('pingpong/seasons?type=double')).body;
  expectStatus(await api('pingpong/matches/'+duoBoard.matches[0].id,'admin','DELETE'),200,'annulla doppio');
  assert.equal((await ranks('double-pairs')).length,0);

  expectStatus(await request(baseUrl, `/api/spese/movements/${movement._id}`, {
    method: 'DELETE', token: accounts.a.token,
  }), 200, 'eliminazione movimento Spese del proprietario');
  const trashA = expectStatus(await request(baseUrl, '/api/trash?projectKey=spese', { token: accounts.a.token }), 200, 'cestino Spese A');
  assert.equal(trashA.items.length, 1);
  expectStatus(await request(baseUrl, `/api/valigia/trips/${trip._id}`, {
    method: 'DELETE', token: accounts.a.token,
  }), 200, 'eliminazione Valigia del proprietario');
  expectStatus(await request(baseUrl, `/api/frigo/products/${frigoCreated._id}`, {
    method: 'DELETE', token: accounts.a.token,
  }), 200, 'eliminazione prodotto Frigo del proprietario');

  expectStatus(await request(baseUrl, `/api/admin/users/${accounts.b.id}/projects`, {
    method: 'PATCH', token: accounts.admin.token,
    body: { adminPassword: accounts.admin.password, allowedProjects: ALL_PROJECTS.filter((key) => key !== 'frigo') },
  }), 200, 'revoca Frigo a B');
  expectStatus(await request(baseUrl, '/api/frigo/products', { token: accounts.b.token }), 403, 'revoca immediata con token esistente');

  {
   const ids=[artist._id];
   for(let n=0;n<4;n++)ids.push((await post('sanremo/admin/artists',{name:'Band '+n,nights:[1]},201,'admin')).artist._id);
   const slot=(await api('sanremo/nights/1')).body.night;
   const update={...slot,sequence:[...ids].reverse(),onStage:ids[1]};
   expectStatus(await api('sanremo/admin/nights/1','admin','PATCH',update),200,'diretta');
   const live=(await api('sanremo/nights/1')).body.night;
   assert.equal(live.artists[0]._id,ids[4]);
   assert.equal(live.onStage,ids[1]);
   const forecast={editionYear:2027,top5:ids,winnerArtistId:ids[0]};
   await post('sanremo/advanced/predictions',forecast);
   await post('sanremo/advanced/admin/rankings/snapshot',{editionYear:2027,type:'final',ranking:ids.map(artistId=>({artistId}))},201,'admin');
   assert.equal((await api('sanremo/advanced/predictions/me?editionYear=2027')).body.prediction.score,100);
   await post('sanremo/advanced/predictions',forecast,409);
  }
  // Recupero password amministrato e cambio obbligatorio.
  expectStatus(await request(baseUrl, '/api/auth/request-password-reset', {
    method: 'POST', body: { email: accounts.a.email },
  }), 200, 'richiesta reset password');
  const pending = expectStatus(await request(baseUrl, '/api/admin/password-reset-requests', { token: accounts.admin.token }), 200, 'lista reset password');
  assert.ok(pending.requests.some((entry) => String(entry._id) === accounts.a.id));
  const temporaryPassword = 'TemporaneaE2E!123';
  expectStatus(await request(baseUrl, `/api/admin/users/${accounts.a.id}/reset-password`, {
    method: 'POST', token: accounts.admin.token, body: { adminPassword: accounts.admin.password, newPassword: temporaryPassword },
  }), 200, 'reset password amministratore');
  expectStatus(await request(baseUrl, '/api/auth/login', { method: 'POST', body: accounts.a }), 401, 'vecchia password rifiutata');
  const temporaryLogin = expectStatus(await request(baseUrl, '/api/auth/login', {
    method: 'POST', body: { email: accounts.a.email, password: temporaryPassword },
  }), 200, 'login password temporanea');
  assert.equal(temporaryLogin.user.mustChangePassword, true);
  const finalPassword = 'FinaleE2E!123';
  expectStatus(await request(baseUrl, '/api/auth/change-password', {
    method: 'POST', token: temporaryLogin.accessToken,
    body: { currentPassword: temporaryPassword, newPassword: finalPassword },
  }), 200, 'cambio password obbligatorio');
  const finalLogin = expectStatus(await request(baseUrl, '/api/auth/login', {
    method: 'POST', body: { email: accounts.a.email, password: finalPassword },
  }), 200, 'login password definitiva');
  assert.equal(finalLogin.user.mustChangePassword, false);
  process.env.PUBLIC_URL='https://albi.test';
  const {issue}=await import('../src/delivery.js');
  let mail;
  await issue(await User.findById(accounts.a.id),async msg=>{mail=msg});
  const token=mail.text.split('#reset=')[1];
  const reset={token,password:'NuovaProva!123'};
  await post('auth/complete-reset',reset);
  await post('auth/complete-reset',reset,400);
  assert.equal((await request(baseUrl,'/api/auth/me',{token:finalLogin.accessToken})).status,401);
  const {snapshot,restore,daily}=await import('../src/backup.js');
  const fs=await import('node:fs/promises');
  const tmp=await fs.mkdtemp((await import('node:os')).tmpdir()+'/albi-check-');
  const secret=(await import('node:crypto')).randomBytes(32).toString('hex');
  await mongoose.connection.db.collection('push_devices').insertOne({endpoint:'https://example.test/test'});
  await mongoose.connection.db.collection('users').updateOne({email:accounts.a.email},{$set:{resetHash:'test-only',resetUntil:new Date()}});
  await daily(mongoose.connection.db,secret);
  await daily(mongoose.connection.db,secret);
  assert.equal(await mongoose.connection.db.collection('vault.files').countDocuments(),1);
  const file=await snapshot(mongoose.connection.db,tmp,secret);
  const copy=mongoose.connection.client.db('check_restore');
  await assert.rejects(restore(copy,file,'a'.repeat(64)));
  assert.ok(await restore(copy,file,secret)>0);
  assert.equal(await copy.collection('users').countDocuments(),3);
  assert.equal(await copy.collection('users').countDocuments({$or:[{resetHash:{$exists:true}},{resetUntil:{$exists:true}}]}),0);
  assert.equal((await copy.listCollections().toArray()).some(x=>['access_sessions','push_devices'].includes(x.name)),false);
  assert.ok((await copy.collection('users').indexes()).some(i=>i.key.email && i.unique));
  assert.equal(await copy.collection('vault.files').countDocuments(),0);
  const corrupted=await fs.readFile(file);
  corrupted[corrupted.length-1]^=1;
  await fs.writeFile(file+'.bad',corrupted);
  const empty=mongoose.connection.client.db('bad_restore');
  await assert.rejects(restore(empty,file+'.bad',secret));
  assert.equal((await empty.listCollections().toArray()).length,0);
  assert.equal((await copy.collection('appunti_notes').findOne({title:'Prova ricorrente'})).tasks[0].checked,true);
  await assert.rejects(restore(copy,file,secret),/non vuota/);
  await fs.rm(tmp,{recursive:true});
});
