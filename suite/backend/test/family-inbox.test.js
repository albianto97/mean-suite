import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {createHash} from 'node:crypto';
process.env.NODE_ENV='test';
process.env.MONGO_URI='mongodb://localhost/test';
process.env.JWT_ACCESS_SECRET='test-only-access-aaaaaaaaaaaaaaaaaaaaaa';
process.env.JWT_REFRESH_SECRET='test-only-refresh-bbbbbbbbbbbbbbbbbbb';
const router=(await import('../src/family.js')).default;
const Family=mongoose.model('Family');

test('Inviti ricevuti, consenso, revoca e isolamento tra destinatari',async t=>{
 const user={email:'recipient@example.test',sub:'b',allowedProjects:[]};
 const token='x'.repeat(43);
 const invitation={email:user.email,until:new Date(Date.now()+3600000),apps:['agenda'],digest:createHash('sha256').update(token).digest('hex')};
 const f=new Family({name:'Casa',owner:'a',members:[{uid:'a',apps:['agenda']}],
   invites:[invitation,{...invitation,until:new Date(0)},{...invitation,email:'other@example.test'}]});
 t.mock.method(Family,'find',()=>({select:async()=>[f]}));
 t.mock.method(Family,'findOne',async filter=>filter.invites?f:null);
 t.mock.method(f,'save',async()=>f);
 const call=async(path,body,who=user)=>{
   const handler=router.stack.find(x=>x.route?.path===path).route.stack[0].handle;
   const res={code:200,status(n){this.code=n;return this},json(value){this.value=value}};
   await handler({user:who,params:{action:body?.action||'join'},body},res,e=>{throw e});
   return res;
 };
 const list=async()=> (await call('/invites')).value.received;
 const items=await list();
 assert.deepEqual(items,(await call('/')).value.received);
 assert.equal(items.length,1);
 assert.deepEqual(Object.keys(items[0]).sort(),['apps','id','name','until']);
 const id=items[0].id;
 const respond=(data,who)=>call('/:action',data,who);
 assert.equal((await respond({id,confirm:true},{...user,email:'wrong@example.test'})).code,400);
 assert.equal((await respond({id:f.invites[1].id,confirm:true})).code,400);
 assert.equal((await respond({token})).value.name,'Casa');
 assert.equal((await respond({id})).value.name,'Casa');
 assert.equal(f.members.length,1);
 assert.equal((await respond({id,confirm:true})).value.ok,true);
 assert.equal(f.members[1].uid,'b');
 assert.deepEqual([...f.members[1].apps],['agenda']);
 assert.deepEqual(await list(),[]);
 assert.equal((await respond({id,confirm:true})).code,400);
 f.invites.push(invitation);
 const declined=(await list())[0].id;
 assert.equal((await respond({id:declined,action:'decline'})).value.ok,true);
 assert.equal((await respond({id:declined,confirm:true})).code,400);
});
