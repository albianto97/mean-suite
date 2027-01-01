import test from 'node:test';
import assert from 'node:assert/strict';
import {dishes,portion} from './pages/tools/cookbook.ts';
import {receiptAmounts} from './pages/spese/receipt.ts';
import {splitCents,installment} from './pages/spese/planning.ts';
test('Tutte le ricette hanno fonte, ingredienti e dosi coerenti',()=>{
 assert.equal(dishes.length,9);
 assert.equal(new Set(dishes.map(d=>d.slug)).size,9);
 for(const d of dishes){
  assert.match(d.slug,/^[a-z-]+$/i);
  assert.ok(d.method.length>60);
  assert.ok(portion(d,2).every(i=>i.qty&&i.name));
  assert.equal(parseFloat(portion(d,4)[0].qty.replace('.','')),parseFloat(portion(d,2)[0].qty)*2)
 }
});
test('Nessun centesimo perso nelle quote',()=>{
 assert.deepEqual(splitCents(-1000,3),[334,333,333]);
 assert.deepEqual(splitCents(-1000,0),[]);
 assert.deepEqual(splitCents(-1,2),[1,0]);
});
test('Simulazione con e senza interessi',()=>{
 assert.equal(installment(1200,12,0).monthly,10000);
 assert.equal(installment(10000,12,12).monthly,88849);
 assert.equal(installment(400,0,2),undefined)
});
test('Il lettore scarta subtotali, IVA, righe con importi ambigui e duplicati',()=>{
 assert.deepEqual(receiptAmounts('Subtotale 10,20\nIVA 1,11\nTOTALE € 12,34\nPagato 12.34\nTOTALE 1,11 2,22'),[12.34]);
 assert.deepEqual(receiptAmounts('Totale 1.234,56'),[])
});
