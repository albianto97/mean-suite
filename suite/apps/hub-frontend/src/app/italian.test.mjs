import test from 'node:test';
import assert from 'node:assert/strict';
import {parseItalian,groceries,commands} from './italian.ts';
const now=new Date(2027,0,1,14);
test('Importo, pagamento e cambio anno',()=>{
 const x=parseItalian('Ho speso ieri 23 euro e 50 per la benzina con carta',now);
 assert.equal(x.payment,'Carta');assert.equal(x.amount,23.5);assert.equal(x.date,'2026-12-31');
 assert.equal(parseItalian('€12,07',now).amount,12.07);
});
test('Promemoria locale e conferma delle date',()=>{
 const x=parseItalian('Ricordami domani alle 18 di chiamare Matteo',now);
 assert.equal(x.time,'18:00');assert.equal(x.date,'2027-01-02');
 assert.equal(parseItalian('Lunedì alle 21 cena',now).date,'2027-01-04');
 assert.throws(()=>parseItalian('31 febbraio',now));assert.throws(()=>parseItalian('Alle 25',now));
});
test('Lista e scadenza del prodotto',()=>{
 assert.deepEqual(groceries('Aggiungi due litri di latte, sei uova, pane e tre pacchi di pasta').map(r=>[r.name,r.qty,r.type]),[['latte',2,'l'],['uova',6,'pz'],['pane',1,'pz'],['pasta',3,'confezioni']]);
 const x=parseItalian('Ho comprato quattro yogurt che scadono il 15 gennaio',now);
 assert.equal(x.date,'2027-01-15');assert.equal(groceries(x.text)[0].name,'yogurt');
});
test('Dettatura composta con numeri in lettere',()=>{
 const parts=commands('Ho speso ventitré euro e cinquanta poi ricordami domani alle diciotto di chiamare Luca');
 assert.equal(parts.length,2);
 assert.equal(parseItalian(parts[0],now).amount,23.5);
 assert.equal(parseItalian(parts[1],now).time,'18:00');
 assert.equal(commands('pane e latte').length,1)
});
