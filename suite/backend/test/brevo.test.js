import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sendBrevo} from '../src/brevo.js';
const mail={from:'test@example.org',to:'user@example.org',subject:'ALBI',text:'https://example.org/login#reset=demo'};
test('Brevo invia la richiesta HTTPS a un solo destinatario',async()=>{
 await sendBrevo(mail,'demo',async(url,init)=>{
  assert.equal(url,'https://api.brevo.com/v3/smtp/email');
  assert.equal(init.headers['api-key'],'demo');
  const data=JSON.parse(init.body);
  assert.deepEqual(data.to,[{email:mail.to}]);
  assert.equal(data.textContent,mail.text);
  assert.equal(data.sender.email,mail.from);
  return Response.json({messageId:'demo'},{status:201});
 });
});
test('Brevo segnala il superamento del limite',async()=>{
 await assert.rejects(sendBrevo(mail,'demo',async()=>new Response(null,{status:429})),/429/);
});
