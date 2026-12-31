import {Router} from 'express';
import mongoose from 'mongoose';
import {z} from 'zod';
import {User} from '../../../shared/models/User.js';

const schema = new mongoose.Schema({
  goals:[{name:String,target:Number}],name:String, owner:String, members:[String], partner:String,
  cash:Number, realized:{type:Number,default:0},
  positions:[{name:String,cost:Number,value:Number}],
  log:[{net:Number,split:Number,other:String,kind:String,label:String,category:String,amount:Number,by:String,at:Date}]
},{optimisticConcurrency:true,timestamps:true});
schema.index({members:1});
export const Wallet = mongoose.model('Wallet',schema);
const money=z.number().int().min(0).max(1e11);
const label=z.string().trim().min(1).max(65);
const entry=z.object({
  kind:z.enum(['Entrata','Uscita','Investi','Valuta','Vendi']),
  share:z.number().int().min(0).max(100).default(50), label, category:z.string().trim().max(100).default(''), amount:money, version:z.number().int().nonnegative()
});
const router=Router();
export default router;
function view(doc,user){
  const {members,owner,__v,...data}=doc.toObject();
  return {...data,version:__v,mine:owner===user.sub};
}
router.get('/',async(req,res)=>{
  const docs=await Wallet.find({members:req.user.sub}).sort({createdAt:1});
  res.json(docs.map(d=>view(d,req.user)));
});
router.post('/',async(req,res)=>{
  const parsed=z.object({name:label,cash:money}).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({message:'Verifica nome e saldo iniziale.'});
  const doc=await Wallet.create({...parsed.data,owner:req.user.sub,members:[req.user.sub],
    log:[{kind:'Apertura',net:parsed.data.cash,amount:parsed.data.cash,by:req.user.email,at:new Date()}]});
  res.status(201).json(view(doc,req.user));
});
router.post('/transfer',async(req,res)=>{
  const id=z.string().regex(/^[a-f0-9]{24}$/);
  const version=z.number().int().nonnegative();
  const input=z.object({from:id,to:id,amount:money.positive(),first:version,second:version}).safeParse(req.body);
  if(!input.success||input.data.from===input.data.to)return res.sendStatus(400);
  const {from,to,amount,first,second}=input.data;
  const ok=await Wallet.db.transaction(async session=>{
    const pick=(_id,__v)=>Wallet.findOne({_id,__v,owner:req.user.sub}).session(session);
    const a=await pick(from,first),b=await pick(to,second);
    if(!a||!b||a.cash<amount||b.cash+amount>1e11)return false;
    const at=new Date();
    for(const doc of [a,b]){
      doc.cash+=doc===a?-amount:amount;
      const net=doc.cash+doc.positions.reduce((s,p)=>s+p.value,0);
      doc.log.push({kind:doc===a?'Giroconto in uscita':'Giroconto in entrata',label:'Giroconto',amount,net,by:req.user.email,at});
      await doc.save({session});
    }
    return true;
  });
  res.sendStatus(ok?204:409);
});
router.post('/:id',async(req,res)=>{
  const fail=(message,status=400)=>res.status(status).json({message});
  if(!mongoose.isObjectIdOrHexString(req.params.id))return fail('Conto non valido.');
  const doc=await Wallet.findOne({_id:req.params.id,members:req.user.sub});
  if(!doc)return fail('Conto non disponibile.',404);
  const conflict=()=>fail('Conto aggiornato da un altro utente. Ricarica prima di riprovare.',409);
  if(req.body?.version!==doc.__v)return conflict();
  if(req.body.kind==='Obiettivo'){
    const goal=z.object({name:label,target:money.refine(n=>n>0)}).safeParse(req.body);
    if(!goal.success)return fail('Inserisci un nome e una cifra positiva.');
    doc.goals.push(goal.data);
  }else if(req.body.kind==='Rimuovi obiettivo'){
    doc.goals.id(String(req.body.id))?.deleteOne();
  }else if(req.body.kind==='Condividi'){
    if(doc.owner!==req.user.sub)return fail('Solo il titolare può gestire gli accessi.',403);
    const email=z.string().trim().toLowerCase().email().or(z.literal('')).safeParse(req.body.email);
    if(!email.success)return fail('Email non valida.');
    doc.members=[doc.owner];doc.partner='';
    if(email.data){
      const other=await User.findOne({email:email.data,allowedProjects:'spese'});
      if(!other||String(other._id)===doc.owner)return fail('Scegli un altro utente abilitato a Spese.');
      doc.members.push(String(other._id));doc.partner=email.data;
    }
  }else{
    const parsed=entry.safeParse(req.body);
    if(!parsed.success)return fail('Controlla importo e descrizione.');
    const {kind,label,amount,category}=parsed.data;
    if(!amount&&!['Valuta','Vendi'].includes(kind))return fail('Inserisci un importo positivo.');
    const pos=doc.positions.find(p=>p.name.toLowerCase()===label.toLowerCase());
    if(['Uscita','Investi'].includes(kind)&&amount>doc.cash)return fail('Liquidità insufficiente.');
    if(['Vendi','Valuta'].includes(kind)&&!pos)return fail('Seleziona un investimento attivo.');
    if(kind==='Entrata')doc.cash+=amount;
    if(kind==='Uscita')doc.cash-=amount;
    if(kind==='Investi'){
      doc.cash-=amount;
      if(pos){pos.cost+=amount;pos.value+=amount;}
      else doc.positions.push({name:label,cost:amount,value:amount});
    }
    if(kind==='Valuta')pos.value=amount;
    if(kind==='Vendi'){doc.cash+=amount;doc.realized+=amount-pos.cost;pos.deleteOne();}
    const net=doc.cash+doc.positions.reduce((s,p)=>s+p.value,0);
    const split=kind==='Uscita'&&doc.partner?Math.round(amount*parsed.data.share/100):undefined;
    const other=split===undefined?undefined:(await User.findById(doc.members.find(id=>id!==req.user.sub)))?.email;
    doc.log.push({kind,label,category,amount,by:req.user.email,at:new Date(),net,split,other});
  }
  try{await doc.save();}catch(e){if(e.name==='VersionError')return conflict();throw e;}
  res.json(view(doc,req.user));
});
