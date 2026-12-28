import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';

const ALL_PROJECTS = ['frigo', 'regali', 'spese', 'pingpong', 'valigia', 'sanremo', 'appunti'];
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

test('Sessioni, secondo fattore e riepiloghi privati', async (t) => {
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

  process.env.MFA_KEY='ab'.repeat(32);
  process.env.PUBLIC_URL='https://suite.example.org';
  const account={email:'check@example.org',password:'Demo-Locale-1234'};
  const call=(path,body,token,method='POST')=>request(baseUrl,'/api/'+path,{method,body,token});
  const reg=await call('auth/register',account);
  await User.updateOne({_id:reg.body.id},{$set:{allowedProjects:ALL_PROJECTS}});
  const login=()=>call('auth/login',account);
  const a=await login(),b=await login(),token=a.body.accessToken;
  const secure=(path,body)=>call('auth/secure/'+path,body,token);
  const mailTest=body=>call('admin/brevo-test',body,token);
  assert.equal((await mailTest({})).status,403);
  await User.updateOne({_id:reg.body.id},{$set:{role:'admin'}});
  assert.equal((await mailTest({})).status,503);
  process.env.BREVO_API_KEY='local-mock';
  process.env.MAIL_FROM='sender@example.org';
  const paused=await mailTest({});
  assert.equal(paused.status,503);
  assert.match(paused.body.error,/a breve disponibile/);
  process.env.ALBI_EMAIL_ENABLED='true';
  const realFetch=globalThis.fetch;
  let mail;
  const mock=t.mock.method(globalThis,'fetch',(url,opts)=>{
    if(url!=='https://api.brevo.com/v3/smtp/email')return realFetch(url,opts);
    mail=JSON.parse(opts.body);
    return Promise.resolve(Response.json({messageId:'test'}));
  });
  assert.equal((await mailTest({to:'other@example.org'})).status,200);
  assert.deepEqual(mail.to,[{email:account.email}]);
  assert.equal((await mailTest({})).status,429);
  mock.mock.restore();
  delete process.env.BREVO_API_KEY;
  await User.updateOne({_id:reg.body.id},{$set:{role:'user'}});
  const cookie=b.headers.get('set-cookie').split(';')[0];
  const refresh=()=>request(baseUrl,'/api/auth/refresh',{method:'POST',headers:{cookie}});
  const unavailable=t.mock.method(User,'findById',()=>{throw Error('Database non raggiungibile')});
  assert.equal((await refresh()).status,503);
  assert.equal((await call('auth/me',undefined,token,'GET')).status,503);
  unavailable.mock.restore();
  assert.equal((await refresh()).status,200);
  assert.equal((await secure('revoke',{id:b.body.user.sid})).status,200);
  assert.equal((await refresh()).status,401);
  assert.equal((await call('auth/me',undefined,b.body.accessToken,'GET')).status,401);
  const pulse=await call('pulse',undefined,token,'GET');
  assert.equal(pulse.body.cards.length,7);
  const order=['sanremo','appunti'];
  process.env.MAIL_FROM='sender@example.org';process.env.SMTP_URL='smtp://localhost';
  delete process.env.ALBI_EMAIL_ENABLED;
  assert.equal((await call('pulse',{weekly:true,order},token,'PUT')).status,503);
  assert.equal((await call('pulse',{weekly:false,order},token,'PUT')).status,200);
  process.env.ALBI_EMAIL_ENABLED='true';
  assert.deepEqual((await call('pulse',{weekly:true,order},token,'PUT')).body.order,order);
  process.env.MAIL_FROM='sender@example.org';process.env.SMTP_URL='smtp://localhost';
  const {weekly}=await import('../src/pulse.js');
  const sent=[];const deliver=()=>weekly(new Date(),async msg=>sent.push(msg));
  delete process.env.ALBI_EMAIL_ENABLED;
  await deliver();assert.equal(sent.length,0);
  process.env.ALBI_EMAIL_ENABLED='true';
  await deliver();await deliver();
  assert.equal(sent.length,1);assert.equal(sent[0].to,account.email);assert.match(sent[0].text,/Sanremo/);assert.doesNotMatch(sent[0].text,/Frigo/);
  const {password}=account;
  assert.equal((await secure('google-start',{})).status,400);
  process.env.GOOGLE_CLIENT_ID='local-test';
  process.env.GOOGLE_CLIENT_SECRET='demo';
  assert.equal((await call('auth/secure/options',undefined,null,'GET')).body.google,false);
  process.env.ALBI_GOOGLE_ENABLED='true';
  const {OAuth2Client}=await import('google-auth-library');
  t.mock.method(OAuth2Client.prototype,'getToken',async()=>({tokens:{id_token:'mock'}}));
  t.mock.method(OAuth2Client.prototype,'verifyIdToken',async()=>({getPayload:()=>({sub:'local-google',email_verified:true,email:account.email})}));
  const link=await secure('manage',{action:'link',password});
  assert.equal(new URL(link.body.url).searchParams.get('redirect_uri'),'https://suite.example.org/login');
  const callback=r=>secure('google-end',{code:'mock',verifier:r.body.verifier,state:r.body.state});
  assert.equal((await callback(link)).body.linked,true);
  assert.equal((await callback(link)).status,400);
  assert.ok((await callback(await secure('google-start',{}))).body.accessToken);
  const setup=await secure('manage',{action:'setup',password});
  assert.equal(setup.status,200);
  const {TOTP}=await import('otpauth');
  const code=new TOTP({secret:setup.body.secret}).generate();
  const confirm=await secure('confirm',{id:setup.body.id,code});
  assert.equal(confirm.body.codes.length,8);
  const trial=await login();assert.ok(trial.body.challenge);assert.ok(!trial.body.accessToken);
  const redeem=async challenge=>secure('otp',{challenge,code:confirm.body.codes[0]});
  assert.ok((await redeem(trial.body.challenge)).body.accessToken);
  assert.equal((await redeem(trial.body.challenge)).status,400);
  assert.equal((await redeem((await login()).body.challenge)).status,400);
  const key=await secure('key-start',{});
  assert.equal(key.body.options.rpId,'suite.example.org');
  assert.equal((await secure('key-end',{id:key.body.id,response:{id:'invalid'}})).status,400);
});
