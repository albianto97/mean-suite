import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
Object.assign(process.env,{NODE_ENV:'test',MONGO_URI:'mongodb://127.0.0.1/test',JWT_ACCESS_SECRET:randomUUID(),JWT_REFRESH_SECRET:randomUUID()});
const {noteInput}=await import('../src/modules/projects/appunti.js');

test('Archivio personale, dati acquisto e anticipi',()=>{
 const input={title:'Test',kind:'warranty',purchase:'2024-02-29',movement:'a'.repeat(24),due:'2026-02-28T08:00:00.000Z'};
 for(const advance of [0,1440,10080,43200])assert.equal(noteInput.parse({...input,advance}).advance,advance);
 for(const invalid of [{due:null},{repeat:'daily'},{advance:-1},{kind:'other'},{purchase:'2025-02-29'},{movement:'../private'}])
   assert.equal(noteInput.safeParse({...input,...invalid}).success,false);
 assert.equal(noteInput.safeParse({title:'Appunto senza tipo'}).success,true);
});
