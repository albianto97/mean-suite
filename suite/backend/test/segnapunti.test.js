import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {MongoMemoryServer} from 'mongodb-memory-server';
import mongoose from 'mongoose';

test('Segnapunti · isolamento, revisioni, delega e revoca',async t=>{
  const mongo=await MongoMemoryServer.create({binary:{version:'7.0.24'},instance:{args:['--nounixsocket']}});
  Object.assign(process.env,{NODE_ENV:'test',MONGO_URI:mongo.getUri('scores'),PROJECT_KEYS:'segnapunti',
    JWT_ACCESS_SECRET:randomUUID(),JWT_REFRESH_SECRET:randomUUID(),CORS_ORIGIN:'http://localhost:4200'});
  const {buildApp}=await import('../src/app.js');
  const {User}=await import('../src/modules/shared/models/User.js');
  await mongoose.connect(process.env.MONGO_URI);
  const server=buildApp().listen(0,'127.0.0.1');
  t.after(async()=>{server.close();await mongoose.disconnect();await mongo.stop()});
  await new Promise(resolve=>server.once('listening',resolve));
  const call=async(path,token,method='GET',body)=>{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
      method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
    return {status:response.status,data:await response.json().catch(()=>null)};
  };
  const emails=[];
  async function login(){
    const data={email:randomUUID()+'@example.org',password:randomUUID()+'Aa2!'};
    emails.push(data.email);
    const reg=await call('auth/register','','POST',data);
    await User.updateOne({_id:reg.data.id},{$set:{allowedProjects:['segnapunti']}});
    const result=await call('auth/login','','POST',data);
    assert.ok(result.data.accessToken);return result.data.accessToken;
  }
  const owner=await login(),other=await login(),third=await login();
  const id=randomUUID(),path='segnapunti/'+id;
  const content={id,names:['A','B'],members:[['A'],['B']],event:'',time:Date.now(),hands:[],
    rules:{game:'Pedro',title:'Pedro',mode:'high',start:0,limit:100,down:false,minimum:false,
      exact:false,negative:false,immediate:false,tie:'extra',gap:2,fields:[{label:'Punti',weight:1}],checkTotal:0}};
  const save=(revision,doc)=>call(path,owner,'PUT',{revision,content:doc});
  assert.equal((await save(0,content)).data.revision,1);
  assert.equal((await save(0,content)).data.revision,1);
  assert.equal((await save(0,{...content,event:'Altro'})).status,409);
  assert.deepEqual((await call('segnapunti',other)).data,[]);
  assert.equal((await call(path+'/share',other,'POST',{})).status,404);
  const {writerCode:code}=(await call(path+'/delegate',owner,'POST',{})).data;
  assert.ok(code);
  assert.equal((await call('segnapunti/join',other,'POST',{code})).status,200);
  assert.equal((await call('segnapunti/join',third,'POST',{code})).status,404);
  const hands=[{values:[[8],[1]],bonus:[0,0],penalty:[0,0],out:[false,false]}];
  const submit=revision=>call('segnapunti/guest/'+id,other,'PUT',{revision,hands});
  assert.equal((await submit(1)).data.revision,2);
  assert.equal((await submit(1)).status,409);
  const ask=()=>call(path+'/confirm-player',owner,'POST',{email:emails[1],revision:2,seat:0});
  assert.equal((await ask()).status,200);
  assert.equal((await ask()).status,409);
  const pending=(await call('segnapunti/confirmations',other)).data.pending[0];
  const answer=token=>call('segnapunti/confirmations/'+pending.id,token,'POST',{accept:true});
  assert.equal((await answer(third)).status,404);
  assert.equal((await answer(other)).status,200);
  assert.equal((await call('segnapunti/confirmations',owner)).data.confirmed.length,1);
  assert.equal((await call(path+'/delegate',owner,'DELETE')).status,204);
  assert.equal((await submit(2)).status,403);
  assert.deepEqual((await call('segnapunti',owner)).data[0].content.hands,hands);
  assert.equal((await save(2,content)).status,200);
  assert.equal((await call('segnapunti/confirmations',owner)).data.confirmed.length,0);
});
