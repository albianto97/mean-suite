import {Component,inject,OnDestroy} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {environment} from '../../../environments/environment';

type Note={_id?:string,__v?:number,title:string,body:string,tag:string,done:boolean,pinned:boolean,due:string|null,advance:number};
const blank=():Note=>({title:'',body:'',tag:'',done:false,pinned:false,due:null,advance:0});
@Component({standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'./appunti.html',styleUrls:['./appunti.css']})
export class AppuntiPage implements OnDestroy{
 private http=inject(HttpClient);
 private base=environment.apiBaseUrl+'/api/appunti';
 private target=inject(ActivatedRoute).snapshot.queryParamMap.get('id');
 notes:Note[]=[];draft=blank();editing=false;busy=false;error='';q='';filter='Aperti';local='';now=Date.now();
 available='Notification' in window&&window.isSecureContext;
 native=this.available&&Notification.permission==='granted'&&sessionStorage.getItem('notes-alerts')==='on';
 timer=setInterval(()=>this.now=Date.now(),15000);
 ngOnDestroy(){clearInterval(this.timer)}
 constructor(){this.load()}
 get open(){return this.notes.filter(n=>!n.done)}
 late(n:Note){return !n.done&&!!n.due&&Date.parse(n.due)<=this.now}
 get overdue(){return this.open.filter(n=>this.late(n)).length}
 get visible(){
   return this.notes.filter(n=>(this.filter==='Tutti'||(this.filter==='Conclusi'?n.done:this.filter==='Scaduti'?this.late(n):this.filter==='In agenda'?n.due&&!n.done:!n.done))
    &&[n.title,n.tag,n.body].join(' ').toLowerCase().includes(this.q.trim().toLowerCase()))
    .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(a.due?Date.parse(a.due):Infinity)-(b.due?Date.parse(b.due):Infinity));
 }
 fail=(e:any)=>{this.busy=false;this.error=e.error?.message||(e.status===403?'È richiesto il permesso di modifica.':'Operazione non riuscita. Riprova.')};
 load(){
   this.busy=true;
   this.http.get<Note[]>(this.base).subscribe({next:list=>{
     this.notes=list;this.busy=false;this.now=Date.now();
     const one=list.find(n=>n._id===this.target);this.target=null;
     if(one)this.edit(one);
   },error:this.fail});
 }
 edit(n=blank()){
   this.error='';this.draft={...n};this.editing=true;
   const d=n.due?new Date(n.due):null;
   this.local=d?new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16):'';
   window.scrollTo(0,0);
 }
 save(){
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
 later(n:Note){this.write({...n,due:new Date(Date.now()+3600000).toISOString(),advance:0})}
 remove(n:Note){
   if(!confirm('Eliminare definitivamente questo appunto e il relativo promemoria?'))return;
   this.busy=true;
   this.http.delete(this.base+'/'+n._id).subscribe({next:()=>{this.editing=false;this.load()},error:this.fail});
 }
 async alerts(){
  this.error='';
  try{
   if(this.native){this.native=false;sessionStorage.removeItem('notes-alerts');return}
   if(await Notification.requestPermission()==='granted'){
    const test=new Notification('ALBI · Avvisi attivi',{body:'Tieni aperta questa scheda per riceverli.'});
    setTimeout(()=>test.close(),4000);
    this.native=true;sessionStorage.setItem('notes-alerts','on');
   }else this.error='Permesso non concesso. Gli avvisi in ALBI restano attivi.';
  }catch{this.error='Questo browser non supporta gli avvisi di sistema. Usa il Centro notifiche.'}
 }
}
