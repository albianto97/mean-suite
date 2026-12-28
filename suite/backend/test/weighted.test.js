import test from 'node:test';
import assert from 'node:assert/strict';
import {weightedRanking} from '../src/modules/projects/pingpong/services/weighted.js';
const wins=(player1,player2,n=1)=>Array.from({length:n},()=>({player1,player2,winnerSide:'side1'}));
const get=list=>Object.fromEntries(weightedRanking(list).flat().map(x=>[x.id,x]));
test('Pari media, avversari diversi e indipendenza dall’ordine',()=>{
 const games=[...wins('A','forte',3),...wins('B','debole',3),...wins('forte','debole',3)];
 const rows=get(games);
 assert.equal(rows.A.average,3);
 assert.equal(rows.A.average,rows.B.average);
 assert.ok(rows.A.index>rows.B.index);
 assert.deepEqual(rows,get(games.reverse()));
});
test('Ripetere lo stesso risultato non aumenta il peso oltre tre sfide',()=>{
 const rows=get(wins('A','B',30));
 assert.equal(rows.A.index,get(wins('A','B',3)).A.index);
 assert.equal(rows.A.played,30);
 assert.equal(rows.A.provisional,true);
 assert.equal(rows.B.average,0);
 assert.equal(rows.B.opponents,1);
});
test('Soglie, equilibrio e gruppi senza collegamenti',()=>{
 const games=[...wins('A','B',2),...wins('B','A',2),...wins('A','C'),...wins('D','A'),...wins('X','Y')];
 assert.equal(weightedRanking(games).length,2);
 const {A}=get(games);
 assert.equal(A.provisional,false);
 assert.equal(A.average,1.5);
 assert.equal(A.index,50);
 assert.equal(get(games.slice(0,4)).A.provisional,true);
 assert.deepEqual(weightedRanking([]),[]);
});
test('Il doppio valuta la coppia come unità e conta anche i risultati del secondo lato',()=>{
 const rows=get([{type:'double',pair1:'ab',pair2:'cd',winnerSide:'side2'}]);
 assert.equal(rows.cd.average,3);
 assert.ok(rows.cd.index>rows.ab.index);
});
