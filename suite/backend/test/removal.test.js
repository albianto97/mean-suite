import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {MongoMemoryReplSet} from 'mongodb-memory-server';
import mongoose from 'mongoose';

test('Cancellazione personale · blocchi, revoca sessioni e isolamento',async t=>{
  const mongo=await MongoMemoryReplSet.create({binary:{version:'7.0.24'},replSet:{count:1,args:['--nounixsocket']}});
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

  async function account(){
    const data={email:randomUUID()+'@example.org',password:randomUUID()+'Aa2!'};
    const reg=await call('auth/register','','POST',data);
    const result=await call('auth/login','','POST',data);
    return {...data,token:result.data.accessToken,uid:reg.data.id};
  }
  const a=await account(),b=await account();
  const manage=(u,options={})=>call('auth/secure/manage',u.token,'POST',{action:'erase',password:u.password,key:'ELIMINA '+u.email,...options});
  assert.equal((await manage(a,{action:'unlock'})).status,200);
  assert.equal((await manage(a,{password:'wrong'})).status,400);
  assert.equal((await manage(a,{key:'ELIMINA'})).status,400);
  const book=await mongoose.model('AlbiBook').create({owner:a.uid,members:[a.uid,b.uid],app:'lista'});
  assert.equal((await manage(a)).status,409);
  await book.deleteOne();
  await User.updateOne({_id:b.uid},{role:'admin'});
  assert.equal((await manage(b)).status,400);
  const notes=mongoose.connection.collection('appunti_notes');
  await notes.insertMany([a,b].map(u=>({userId:new mongoose.Types.ObjectId(u.uid),title:'Personale'})));
  assert.equal((await manage(a)).status,200);
  assert.equal(await User.findById(a.uid),null);
  assert.ok(await User.findById(b.uid));
  assert.equal(await notes.countDocuments(),1);
  assert.equal((await call('auth/secure',a.token)).status,401);
});
