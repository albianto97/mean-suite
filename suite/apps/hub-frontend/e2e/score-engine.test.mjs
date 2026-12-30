import test from 'node:test';
import assert from 'node:assert/strict';
import {preset,replay,points} from '../src/app/pages/segnapunti/engine.ts';
const hand=values=>({values:values.map(v=>[v]),bonus:values.map(()=>0),penalty:values.map(()=>0),out:values.map(()=>false)});
const run=(rules,...turns)=>replay({rules,names:turns[0].map(String),hands:turns.map(hand)});
test('Traguardo e correzione ricalcolano la vittoria a fine mano',()=>{
 const r=preset('Pedro');
 assert.deepEqual(run(r,[92,97],[12,5]).winners,[0]);
 assert.deepEqual(run(r,[92,97],[8,5]).winners,[1]);
 assert.deepEqual(run(r,[92,97],[3,1]).winners,[]);
});
test('Zero esatto e sforamento',()=>{
 const r={...preset('Freccette'),start:12};
 assert.deepEqual(run(r,[15,2],[12,1]).history,[[12,10],[0,10]]);
});
test('Limite di penalità, spareggio riservato ai primi',()=>{
 const r={...preset('Scala 40'),limit:100};
 assert.deepEqual(run(r,[102,74,74]).active,[1,2]);
 assert.deepEqual(run(r,[102,74,74],[0,5,4]).winners,[2]);
});
test('Mani fisse, vittoria condivisa e distacco',()=>{
 const r={...preset('UNO'),limit:2,tie:'share'};
 assert.deepEqual(run(r,[3,4],[2,1]).winners,[0,1]);
 assert.deepEqual(run({...r,tie:'gap'},[3,4],[2,2],[0,1]).winners,[0]);
});
test('Eliminazioni simultanee ripristinano le vite precedenti',()=>{
 const r={...preset('Pedro'),mode:'lives',start:5,limit:0,down:true};
 assert.deepEqual(run(r,[2,2,5],[3,3,0],[1,3,0]).winners,[0]);
});
test('Briscola con pareggio e vittoria al meglio di cinque',()=>{
 assert.deepEqual(run(preset('Briscola'),[60,60],[70,50],[30,90],[80,40],[61,59]).scores,[3,1]);
});
test('Bonus, penalità e terzi',()=>{
 const h=hand([0,0]);h.values[0]=[120,1,1,1,0,20];
 assert.equal(points(preset('Burraco'),h,0),500);
 h.values[0]=[1,8,1,0];assert.equal(points(preset('Tressette'),h,0),4);
 h.values[0]=[30,6,1];assert.equal(points(preset('Flip 7'),h,0),51);
});
import {fixtures} from '../src/app/pages/segnapunti/engine.ts';
test('Calendario del girone, nessun incontro doppio o giocatore su due tavoli',()=>{
 for(let n=3;n<=10;n++){
  const list=fixtures(n,false);
  assert.equal(list.length,n*(n-1)/2);
  assert.equal(new Set(list.map(({a,b})=>[a,b].sort().join('-'))).size,list.length);
  assert.equal(new Set(list.flatMap(({a,b,round})=>[a+'-'+round,b+'-'+round])).size,list.length*2);
 }
 assert.equal(fixtures(8,true).length,4);
});
