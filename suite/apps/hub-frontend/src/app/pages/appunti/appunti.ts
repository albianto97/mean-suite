import {archiveStatus,expiry} from './archive';
import {Voice,Drafts} from '../../voice';
import {parseItalian,groceries} from '../../italian';
import {UserStore} from '../../core/auth/user-store.service';
import {firstValueFrom} from 'rxjs';
import {Sections} from '../../sections';
import {Component,inject,OnDestroy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute} from '@angular/router';
import {environment} from '../../../environments/environment';

type Attachment={name:string,data:string};
type Note={kind?:'note'|'document'|'warranty',purchase?:string,movement?:string,files:Attachment[],tasks:{text:string,checked:boolean}[],repeat:string,_id?:string,__v?:number,title:string,body:string,tag:string,done:boolean,pinned:boolean,due:string|null,advance:number};
const blank=():Note=>({files:[],tasks:[],repeat:'none',title:'',body:'',tag:'',done:false,pinned:false,due:null,advance:0});
@Component({standalone:true,imports:[Voice,CommonModule,FormsModule],templateUrl:'./appunti.html',styleUrls:['./appunti.css']})
export class AppuntiPage implements OnDestroy{
 draftsService=inject(Drafts);
 area:'all'|'document'|'warranty'='all';
 status=archiveStatus;
 months=24;
 receiptAvailable=false;
 get archive(){return this.draft.kind==='warranty'||this.draft.kind==='document'}
 get soon(){return this.open.filter(n=>n.kind===this.area&&archiveStatus(n.due,this.now)==='Entro 30 giorni').length}
 switchArea(area:typeof this.area){
   this.area=area;this.q='';this.filter='Aperti';
 }
 createEntry(){
   if(this.area==='all'){this.edit();return}
   this.edit({...blank(),kind:this.area,purchase:'',advance:10080})
 }
 calculate(){
   const value=expiry(this.draft.purchase||'',this.months);
   if(!value){this.error='Verifica data di acquisto e durata da 1 a 600 mesi.';return}
   this.local=value;this.error=''
 }
 fromPurchase(raw:string){
   try{
     const item=JSON.parse(raw.slice(9));
     if(!/^[a-f0-9]{24}$/i.test(item.id)||!expiry(item.date,1)||typeof item.title!=='string'||!Number.isFinite(item.amount))return false;
     this.switchArea('warranty');
     const existing=this.notes.find(n=>n.kind==='warranty'&&n.movement===item.id);
     this.edit(existing||{...blank(),kind:'warranty',movement:item.id,purchase:item.date,title:item.title.slice(0,120),advance:10080,body:'Acquisto · '+item.amount.toLocaleString('it-IT',{style:'currency',currency:'EUR'})});
     this.receiptAvailable=!!item.receipt;
     if(existing)this.error='Garanzia già presente. Puoi aggiornarla qui.';
     return true
   }catch{return false}
 }
 async importReceipt(){
   if(this.busy||!this.draft.movement)return;
   this.busy=true;this.error='';
   try{
     const {receipt}=await firstValueFrom(this.http.get<{receipt:string}>(environment.apiBaseUrl+'/api/spese/movements/'+this.draft.movement+'/receipt'));
     const files=this.draft.files;
     if(files.some(f=>f.data===receipt)){this.error='Scontrino già allegato.';return}
     if(files.length>=3||files.reduce((s,f)=>s+f.data.length,receipt.length)>810000){this.error='Spazio insufficiente per lo scontrino.';return}
     files.push({name:'Scontrino.jpg',data:receipt});
   }catch{this.error='Scontrino non disponibile.'}finally{this.busy=false}
 }

 dictate(text:string){
   const p=parseItalian(text);
   this.draft.title=(p.text||text).slice(0,90);this.draft.body=text;
   this.local=p.time||p.dated?p.date+'T'+(p.time||'09:00'):'';
 }

 sections=inject(Sections);
 private http=inject(HttpClient);
 private base=environment.apiBaseUrl+'/api/appunti';
 private target=inject(ActivatedRoute).snapshot.queryParamMap.get('id');
 compact=false;notes:Note[]=[];draft=blank();editing=false;busy=false;error='';q='';filter='Aperti';local='';now=Date.now();
 available='Notification' in window&&window.isSecureContext;
 native=this.available&&Notification.permission==='granted'&&sessionStorage.getItem('notes-alerts')==='on';
 timer=setInterval(()=>this.now=Date.now(),15000);
 owner=inject(UserStore).get()!.sub;
 offline=localStorage.getItem('albi-notes-offline')===this.owner;
 drafts=()=>Object.keys(localStorage).filter(k=>k.startsWith('albi-draft:'+this.owner+':'));
 syncing=false;
 sync=async()=>{
   if(this.syncing||!navigator.onLine)return;
   this.syncing=true;let changed=false;
   try{
     for(const k of this.drafts()){
       const item=JSON.parse(localStorage.getItem(k)||'null');
       if(!item)continue;
       await firstValueFrom(this.http.post(this.base,{...item,owner:this.owner}));
       localStorage.removeItem(k);changed=true;
     }
   }catch{this.error='Bozze non sincronizzate. Riprova quando torni online.'}
   finally{this.syncing=false;if(changed)this.load()}
 }
 toggleOffline(){
   if(this.offline)localStorage.removeItem('albi-notes-offline');
   else if(confirm('Solo su un dispositivo personale. Le nuove bozze saranno leggibili in memoria locale fino alla sincronizzazione.'))localStorage.setItem('albi-notes-offline',this.owner);
   this.offline=localStorage.getItem('albi-notes-offline')===this.owner;
 }
 ngOnDestroy(){this.cancelRemoval();clearInterval(this.timer);window.removeEventListener('online',this.sync)}
 constructor(){this.load();void this.sync();window.addEventListener('online',this.sync)}
 get open(){return this.notes.filter(n=>!n.done)}
 late(n:Note){return !n.done&&!!n.due&&Date.parse(n.due)<=this.now}
 get overdue(){return this.open.filter(n=>this.late(n)).length}
 get visible(){
   return this.notes.filter(n=>n._id!==this.pending?._id&&(this.area==='all'||n.kind===this.area)&&(this.filter==='Tutti'||(this.filter==='Conclusi'?n.done:this.filter==='Scaduti'?this.late(n):this.filter==='In agenda'?n.due&&!n.done:!n.done))
    &&[n.title,n.tag,n.body].join(' ').toLowerCase().includes(this.q.trim().toLowerCase()))
    .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(a.due?Date.parse(a.due):Infinity)-(b.due?Date.parse(b.due):Infinity));
 }
 fail=(e:any)=>{this.busy=false;this.error=e.error?.message||(e.status===403?'È richiesto il permesso di modifica.':'Operazione non riuscita. Riprova.')};
 load(){
   this.busy=true;
   this.http.get<Note[]>(this.base).subscribe({next:list=>{
     this.notes=list;this.busy=false;this.now=Date.now();
     const one=list.find(n=>n._id===this.target);this.target=null;
     const text=this.draftsService.take('appunti');
     if(text?.startsWith('warranty:')&&this.fromPurchase(text))return;
     if(text!==undefined){this.edit();if(text)this.dictate(text)}
     else if(one)this.edit(one);
   },error:this.fail});
 }
 edit(n=blank()){
   this.months=24;this.receiptAvailable=!!n.movement;this.task='';this.error='';this.draft={...blank(),...structuredClone(n)};this.editing=true;
   const d=n.due?new Date(n.due):null;
   this.local=d?new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16):'';
   window.scrollTo(0,0);
 }
 task='';
 addTask(){if(this.task.trim()&&this.draft.tasks.length<80){this.draft.tasks.push({text:this.task.trim(),checked:false});this.task=''}}
 async attach(input:HTMLInputElement){
  const f=input.files?.[0];if(!f)return;input.value='';
  if(f.type.startsWith('image/')&&f.size>500000&&f.size<=16000000){
    this.busy=true;
    try{
      const image=await createImageBitmap(f);
      const canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(image.width,image.height));
      canvas.width=image.width*scale;canvas.height=image.height*scale;
      const ctx=canvas.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
      for(const q of [.85,.7,.5]){
        const data=canvas.toDataURL('image/jpeg',q);
        if(this.draft.files.length<3&&this.draft.files.reduce((s,x)=>s+x.data.length,data.length)<810000){
          this.draft.files.push({name:f.name.slice(-115)+'.jpg',data});this.error='';return
        }
      }
    }catch{this.error='Immagine non leggibile.';return}finally{this.busy=false}
  }
  if(!['image/png','image/jpeg','application/pdf','text/plain'].includes(f.type)||this.draft.files.length>=3||this.draft.files.reduce((s,x)=>s+x.data.length,0)+f.size*1.34>810000){this.error='Allega fino a 3 PDF, PNG, JPEG o TXT, 600 kB complessivi.';return}
  this.busy=true;const r=new FileReader();
  r.onload=()=>{this.draft.files.push({name:f.name.slice(-120),data:String(r.result)});this.busy=false;this.error=''};
  r.onerror=()=>{this.error='Lettura fallita';this.busy=false};r.readAsDataURL(f)
 }
 download(f:Attachment){const link=document.createElement('a');link.download=f.name;link.href=f.data;link.click()}
 checked(n:Note){return n.tasks?.filter(t=>t.checked).length||0}
 save(){
   if(this.draft.kind==='warranty'&&!this.local){this.error='Inserisci la scadenza della garanzia.';return}
   if(this.draft.purchase&&this.local&&this.draft.purchase>this.local.slice(0,10)){this.error='La scadenza precede l’acquisto.';return}
   this.addTask();
   if(!this.local)this.draft.repeat='none';
   if(!this.draft.title.trim()){this.error='Scrivi un titolo.';return}
   const d=this.local?new Date(this.local):null;
   if(d&&(!Number.isFinite(+d)||new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)!==this.local)){this.error='Controlla data e ora locali.';return}
   this.write({...this.draft,due:d?d.toISOString():null,advance:d?this.draft.advance:0},true);
 }
 write(n:Note,fromForm=false){
   if(this.busy)return;
   this.error='';this.busy=true;
   const req=n._id?this.http.put(this.base+'/'+n._id,n):this.http.post(this.base,n);
   req.subscribe({next:()=>{this.editing=false;if(fromForm){this.filter=n.done?'Conclusi':'Aperti';this.q=''}this.load()},error:this.fail});
 }
 toggle(n:Note){this.write({...n,done:!n.done})}
 later(n:Note,minutes=60){const d=new Date();if(minutes===1440)d.setDate(d.getDate()+1);else d.setMinutes(d.getMinutes()+minutes);this.write({...n,due:d.toISOString(),advance:0})}
 copy(n:Note){this.edit({...blank(),kind:n.kind,purchase:n.purchase,title:n.title.slice(0,80)+' · copia',body:n.body,tag:n.tag,files:n.files||[],tasks:n.tasks||[]})}
 pending?:Note;
 deletion?:ReturnType<typeof setTimeout>;
 touch?:Touch;
 startSwipe(e:TouchEvent){this.touch=e.touches.length===1?e.touches[0]:undefined}
 swipe(e:TouchEvent,n:Note){
   const a=this.touch,b=e.changedTouches[0];this.touch=undefined;
   if(!a||!b||this.busy||Math.abs(b.clientY-a.clientY)>35)return;
   if(b.clientX-a.clientX>85)this.edit(n);
   if(a.clientX-b.clientX>85)this.remove(n)
 }
 cancelRemoval(){clearTimeout(this.deletion);this.pending=undefined}
 remove(n:Note){
   if(this.pending||!n._id||!confirm('Spostare nel cestino? Puoi annullare entro 6 secondi.'))return;
   this.pending=n;this.editing=false;
   this.deletion=setTimeout(()=>{
     this.pending=undefined;
     this.http.delete(this.base+'/'+n._id).subscribe({next:()=>{this.notes=this.notes.filter(r=>r._id!==n._id)},error:this.fail});
   },6000)
 }
 async alerts(){
  this.error='';
  try{
   if(this.native){this.native=false;sessionStorage.removeItem('notes-alerts');return}
   if(await Notification.requestPermission()==='granted'){
    const test=new Notification('ALBA · Avvisi attivi',{body:'Tieni aperta questa scheda per riceverli.'});
    setTimeout(()=>test.close(),4000);
    this.native=true;sessionStorage.setItem('notes-alerts','on');
   }else this.error='Permesso non concesso. Gli avvisi in ALBA restano attivi.';
  }catch{this.error='Questo browser non supporta gli avvisi di sistema. Usa il Centro notifiche.'}
 }
}
