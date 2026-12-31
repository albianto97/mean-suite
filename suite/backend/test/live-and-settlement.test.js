import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {scheduled,settings} from '../src/modules/projects/sanremo/schedule.js';
import {balances} from '../src/modules/projects/balances.js';
test('Tutte le serate, ora italiana, con chiusura esclusiva e gestione manuale',()=>{
 for(let n=1;n<=5;n++){
  const night={number:n};
  const start=Date.UTC(2027,1,15+n,19),end=Date.UTC(2027,1,16+n,3);
  assert.deepEqual([start-1,start,end-1,end].map(now=>scheduled(night,now).status),['closed','open','open','closed']);
  assert.equal(scheduled({...night,mode:'closed'},start).status,'closed');
  assert.equal(scheduled({...night,mode:'open'},end).status,'open');
 }
 const config={mode:'auto',opensAt:'2027-02-16T21:15',closesAt:'2027-02-17T02:10',rankingsVisible:true};
 assert.equal(scheduled(settings(config),Date.UTC(2027,1,16,20,15)).status,'open');
 assert.equal(settings({...config,closesAt:config.opensAt}),null);
 assert.equal(settings({...config,mode:'unknown'}),null);
});
test('Quote ripartite senza perdere centesimi',()=>{
 const c={people:['A','B','C'],rows:[{amount:10,person:'A',weights:[1,1,1]}]};
 assert.deepEqual(balances(c).net,[666,-333,-333]);
});
test('Il rimborso aggiorna viaggio e Spese nella stessa transazione solo per chi paga',async t=>{
 process.env.MONGO_URI='mongodb://localhost/test';
 process.env.JWT_ACCESS_SECRET='test-only-access-aaaaaaaaaaaaaaaaaaaaaa';
 process.env.JWT_REFRESH_SECRET='test-only-refresh-bbbbbbbbbbbbbbbbbbb';
 const {books}=await import('../src/modules/projects/organizer.js');
 const handler=books.stack.find(l=>l.route?.path==='/:id/settle').route.stack[0].handle;
 const Book=mongoose.model('AlbiBook'),Movement=mongoose.model('spese_movements');
 const session={},moves=[];
 const book={revision:2,_id:'1',owner:'me',members:['me','friend'],content:{name:'Vacanza',people:['A','B'],rows:[{person:'A',amount:12.5,weights:[1,1]}]}};
 t.mock.method(mongoose.connection,'transaction',cb=>cb(session));
 t.mock.method(Book,'findOne',f=>({session:s=>s===session&&f.revision===book.revision&&f.members==='me'?structuredClone(book):null}));
 t.mock.method(Book,'findOneAndUpdate',(f,update,opt)=>{
  assert.equal(opt.session,session);assert.equal(f.revision,book.revision);
  book.revision++;book.content=update.$set.content;return book;
 });
 t.mock.method(Movement,'create',([m],opt)=>{assert.equal(opt.session,session);moves.push(m)});
 const call=async(amount,role='editor')=>{
  const res={code:200,sendStatus(c){this.code=c},status(c){this.code=c;return this},json(){}};
  await handler({projectKey:'dividi',user:{sub:'me',allowedProjects:['spese'],projectRoles:{spese:role}},params:{id:'1'},body:{from:'B',to:'A',amount,revision:2}},res);
  return res.code;
 };
 assert.equal(await call(6.25,'viewer'),403);
 assert.equal(await call(10),409);
 assert.equal(await call(6.25),200);
 assert.equal(await call(6.25),409);
 assert.deepEqual(balances(book.content).pay,[]);
 assert.equal(moves.length,1);assert.equal(moves[0].userId,'me');assert.equal(moves[0].amount,6.25);
});
