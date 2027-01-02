import test from 'node:test';
import assert from 'node:assert/strict';
import {SanremoArtist} from '../src/modules/projects/sanremo/models/sanremo.model.js';

test('Ritratti facoltativi senza URL remoti, con limite di dimensione',async()=>{
 for(const imageUrl of [undefined,'','data:image/jpeg;base64,/9j/']){
  await new SanremoArtist({name:'Test',imageUrl}).validate()
 }
 for(const imageUrl of ['https://example.org/a.jpg','data:image/svg+xml;base64,QQ==','data:image/jpeg;base64,'+'A'.repeat(100000)]){
  await assert.rejects(new SanremoArtist({name:'Test',imageUrl}).validate(),/imageUrl/)
 }
})
