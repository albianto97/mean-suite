import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {MongoMemoryReplSet} from 'mongodb-memory-server';
import mongoose from 'mongoose';

test('Secret Santa privato, condivisione e revisioni',async t=>{
  const mongo=await MongoMemoryReplSet.create({binary:{version:'7.0.24'},replSet:{count:1,args:['--nounixsocket']}});
  Object.assign(process.env,{NODE_ENV:'test',MONGO_URI:mongo.getUri('scores'),PROJECT_KEYS:'regali,dividi,serate,spese',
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
  async function login(){
    const data={email:randomUUID()+'@example.org',password:randomUUID()+'Aa2!'};
    const reg=await call('auth/register','','POST',data);
    await User.updateOne({_id:reg.data.id},{$set:{allowedProjects:['regali','dividi','serate','spese']}});
    const result=await call('auth/login','','POST',data);
    assert.ok(result.data.accessToken);return {token:result.data.accessToken,id:reg.data.id,email:data.email};
  }
  const owner=await login(),other=await login(),third=await login();
  const fourth=await login(),outside=await login();
  const members=[owner,other,third,fourth],ids=members.map(u=>u.id);
  const api='regali/santa';
  const create=(participants,exclusions)=>call(api,owner.token,'POST',{title:'Festa',members:participants,day:'2027-01-05',budget:1500,exclusions});
  assert.equal((await create(ids.slice(0,2),[ids.slice(0,2)])).status,422);
  assert.equal((await create([ids[0],ids[0]],[])).status,400);
  const result=await create(ids,[ids.slice(0,2)]);
  assert.equal(result.status,201);
  const path=api+'/'+result.data.id;
  const recipients=[];
  for(const u of members){
   const list=await call(api,u.token);assert.equal(list.data.length,1);
   assert.equal('pairs' in list.data[0],false);
   const one=await call(path+'/mine',u.token);
   assert.notEqual(one.data.id,u.id);
   if(ids.slice(0,2).includes(u.id))assert.ok(!ids.slice(0,2).includes(one.data.id));
   assert.deepEqual((await call(path+'/mine',u.token)).data,one.data);
   recipients.push(one.data.id);
  }
  assert.deepEqual(recipients.sort(),ids.slice().sort());
  assert.equal((await call(path+'/mine',outside.token)).status,404);
  assert.equal((await call(path+'/close',other.token,'POST',{})).status,404);
  assert.equal((await call(path+'/close',owner.token,'POST',{})).status,204);
  assert.equal((await call(path+'/mine',third.token)).status,404);
  const content={name:'Viaggio',rows:[],people:['A','B']};
  const book=await call('dividi',owner.token,'POST',{content});
  assert.equal(book.status,201);
  const url='dividi/'+book.data.id;
  assert.equal((await call(url,other.token,'PUT',{content,revision:1})).status,409);
  assert.deepEqual((await call('dividi',other.token)).data,[]);
  assert.equal((await call(url+'/access',owner.token,'POST',{revision:1,email:other.email})).status,200);
  assert.equal((await call(url,other.token,'PUT',{content,revision:2})).status,200);
  assert.equal((await call(url,owner.token,'PUT',{content,revision:2})).status,409);
  assert.equal((await call(url+'/access',owner.token,'POST',{revision:3,revoke:true})).status,200);
  assert.deepEqual((await call('dividi',other.token)).data,[]);
  const wallets='spese/wallets';
  const open=async(name)=> (await call(wallets,owner.token,'POST',{name,cash:1000})).data;
  const a=await open('Casa'),b=await open('Viaggi');
  const transfer={from:a._id,to:b._id,amount:300,first:a.version,second:b.version};
  const move=(u,p)=>call(wallets+'/transfer',u.token,'POST',p);
  assert.equal((await move(other,transfer)).status,409);
  assert.equal((await move(owner,{...transfer,amount:1500})).status,409);
  assert.equal((await move(owner,transfer)).status,204);
  assert.equal((await move(owner,transfer)).status,409);
  assert.deepEqual((await call(wallets,owner.token)).data.map(w=>w.cash),[700,1300]);
  const {SpeseLegendModel}=await import('../src/modules/projects/spese/models/spese-legend.model.js');
  await SpeseLegendModel().create({description:'Pranzo',category:'Cibo',priority:'Primarie 🟢',color:'#abcdef'});
  const receipt='data:image/jpeg;base64,/9j/2Q==';
  const base='spese/movements';
  const movement=await call(base,owner.token,'POST',{description:'Pranzo',date:new Date().toISOString(),amount:14,receipt});
  assert.equal(movement.status,201);
  assert.equal(movement.data.movement.hasReceipt,true);
  assert.equal('receipt' in movement.data.movement,false);
  const read=base+'/'+movement.data.movement._id;
  assert.equal((await call(read+'/receipt',other.token)).status,404);
  assert.equal((await call(read+'/receipt',owner.token)).data.receipt,receipt);
  assert.equal('receipt' in (await call(base,owner.token)).data.movements[0],false);
  assert.equal((await call(read,owner.token,'PATCH',{receipt:null})).status,200);
  assert.equal((await call(read+'/receipt',owner.token)).status,404);
  const row={id:randomUUID(),name:'Cena',person:'',amount:0,qty:0,extra:0,date:'2027-01-02',type:'',notes:'',weights:[],votes:[owner.id,other.id],done:false};
  const party=await call('serate',owner.token,'POST',{content:{...content,rows:[row]}});
  assert.deepEqual(party.data.content.rows[0].votes,[owner.id]);
  const agenda='calendar/events?from=2027-01-01&to=2027-01-03';
  assert.ok((await call(agenda,owner.token)).data.events.some(e=>e.sourceId===row.id));
  assert.ok(!(await call(agenda,other.token)).data.events.some(e=>e.sourceId===row.id));
});
