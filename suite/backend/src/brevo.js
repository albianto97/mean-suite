export const emailEnabled = () => process.env.ALBI_EMAIL_ENABLED === "true";
export const brevoReady = () => emailEnabled() && !!(process.env.BREVO_API_KEY && process.env.MAIL_FROM && process.env.PUBLIC_URL);
export async function sendBrevo(msg,key,request=fetch){
 const response=await request('https://api.brevo.com/v3/smtp/email',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
  headers:{'api-key':key,'Content-Type':'application/json',Accept:'application/json'},
  body:JSON.stringify({sender:{name:'ALBI Suite',email:msg.from},to:[{email:msg.to}],subject:msg.subject,textContent:msg.text})
 });
 if(!response.ok)throw Error('Brevo HTTP '+response.status);
 return response.json();
}
