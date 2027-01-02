import {UserStore} from '../../../core/auth/user-store.service';
import {Component,inject,ViewEncapsulation,HostListener} from '@angular/core';
import {RouterLink} from '@angular/router';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../../environments/environment';
import {GiftProduct,RegaliAdvancedService,RegaliUser} from '../../../core/regali/regali-advanced.service';
type Draw={id:string,title:string,count:number,day:string,budget:number,organizer:boolean,playing:boolean};
const cards=[
 'Tutti passano il regalo di un posto a sinistra.',
 'Tutti passano il regalo di due posti a destra.',
 'Scambia il tuo regalo con una mamma.',
 'Scambia il regalo con la persona più sportiva.',
 'Scambia il regalo con chi ti ha fatto ridere di più stasera.',
 'Scambia il tuo regalo con la persona che trovi più bella.',
 'Scambia il regalo con chi ha fatto più brindisi.',
 'Scambia il regalo con chi conosci da più tempo.',
 'Scambia il regalo con chi è arrivato per ultimo.',
 'Scambia il regalo con chi ha il compleanno più vicino.',
 'Scambia il regalo con chi indossa qualcosa di rosso.',
 'Scambia con la persona alla tua destra, poi cambiate posto.',
 'Tutti passano il regalo a destra finché chi ha pescato dice stop.',
 'Scegli due persone che devono scambiarsi i pacchi.',
 'Scambia il regalo con chi ha viaggiato di più per essere qui.',
 'Scambia il regalo con chi ha il pacco più piccolo.',
 'Scegli una persona e sfidala a carta, forbice, sasso. Chi vince decide se scambiare.',
 'Tutti passano il regalo di un posto a destra.',
 'Scambia con chi ha la risata più contagiosa.',
 'Scambia con una persona che ha un animale in casa.',
 'Scambia con chi ha il nome più lungo.',
 'Scambia con chi ha la batteria del telefono più scarica.',
 'Scambia con chi è più bravo a cucinare.',
 'Scegli tu se tenere il regalo o proporre uno scambio.'
];
function shuffle<T>(list:T[]){
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list;
}
@Component({standalone:true,imports:[FormsModule,CommonModule,RouterLink],encapsulation:ViewEncapsulation.ShadowDom,
 templateUrl:'./santa.html',styleUrls:['../../segnapunti/score.css','./santa.css']})
export class SantaPage{
 private gifts=inject(RegaliAdvancedService);
 private http=inject(HttpClient);
 private base=environment.apiBaseUrl+'/api/regali/santa';
 users:RegaliUser[]=[];draws:Draw[]=[];chosen:string[]=[];exclusions:string[][]=[];
 a='';b='';title='Secret Santa';day='';budget=20;busy=false;error='';mode='private';
 recipient?:{id:string,email:string};opened='';products:GiftProduct[]=[];
 guests='';custom='';include=true;deck:string[]=[];order:string[]=[];rounds=1;step=-1;played:string[]=[];done=false;
 private session=0;
 private pref='albi.santa.'+inject(UserStore).get()?.sub;
 groups:{name:string,ids:string[]}[]=JSON.parse(localStorage.getItem(this.pref)||'[]');
 saveGroup(){
   const name=prompt('Nome del gruppo su questo dispositivo')?.trim().slice(0,40);
   if(!name)return;
   this.groups=[...this.groups.filter(g=>g.name!==name),{name,ids:[...this.chosen]}];
   this.storeGroups()
 }
 private storeGroups(){try{localStorage.setItem(this.pref,JSON.stringify(this.groups))}catch{this.error='Impossibile salvare i gruppi.'}}
 removeGroup(name:string){this.groups=this.groups.filter(g=>g.name!==name);this.storeGroups()}
 useGroup(ids:string[]){
   this.chosen=ids.filter(id=>this.users.some(u=>u._id===id));this.a=this.b='';this.exclusions=[];
   this.error=ids.length===this.chosen.length?'':'Alcuni utenti non sono più disponibili. Controlla i partecipanti.'
 }
 constructor(){void this.load()}
 async load(){
   try{
    const [u,d]=await Promise.all([firstValueFrom(this.gifts.users()),firstValueFrom(this.http.get<Draw[]>(this.base))]);
    this.users=u.users;this.draws=d;
   }catch{this.error='Impossibile caricare i sorteggi. Riprova.'}
 }
 @HostListener('document:visibilitychange') hide(){this.session++;this.opened='';this.recipient=undefined;this.products=[]}
 switch(mode:string){this.hide();this.mode=mode;this.error=''}
 name(id:string){return this.users.find(u=>u._id===id)?.email||'—'}
 toggle(id:string){
   this.chosen=this.chosen.includes(id)?this.chosen.filter(x=>x!==id):[...this.chosen,id];
   this.exclusions=this.exclusions.filter(pair=>pair.every(x=>this.chosen.includes(x)));this.a=this.b='';
 }
 exclude(){
   if(this.a&&this.b&&this.a!==this.b&&!this.exclusions.some(pair=>pair.includes(this.a)&&pair.includes(this.b)))this.exclusions.push([this.a,this.b]);
   this.a=this.b='';
 }
 async create(){
   if(this.busy||!confirm('Confermi il sorteggio? Ogni partecipante riceverà un avviso in ALBA.'))return;
   this.busy=true;this.error='';
   try{
     await firstValueFrom(this.http.post(this.base,{members:this.chosen,title:this.title,budget:Math.round((this.budget||0)*100),day:this.day,exclusions:this.exclusions}));
     this.chosen=[];this.exclusions=[];this.switch('private');await this.load();
   }catch(e:any){this.error=e.error?.error||'Sorteggio non riuscito.'}finally{this.busy=false}
 }
 async reveal(d:Draw){
   if(this.busy)return;
   this.hide();const request=this.session;this.busy=true;this.error='';
   try{
     const user=await firstValueFrom(this.http.get<{id:string,email:string}>(this.base+'/'+d.id+'/mine'));
     if(request!==this.session||document.hidden||this.mode!=='private')return;
     this.recipient=user;this.opened=d.id;
     const list=await firstValueFrom(this.gifts.products(user.id));
     if(this.opened===d.id)this.products=list.products.filter(p=>(p.availableQuantity??1)>0).sort((a,b)=>(a.price||0)-(b.price||0));
   }catch{this.error='Abbinamento o lista non disponibile. Aggiorna la pagina.'}finally{this.busy=false}
 }
 async close(d:Draw){
   if(!confirm('Chiudere il sorteggio per tutti? Gli abbinamenti non saranno più consultabili.'))return;
   try{await firstValueFrom(this.http.post(this.base+'/'+d.id+'/close',{}));this.hide();await this.load()}catch{this.error='Chiusura non riuscita.'}
 }
 start(){
   this.error='';
   const names=this.guests.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
   const options=[...new Set([...(this.include?cards:[]),...this.custom.split('\n').map(s=>s.trim()).filter(Boolean)])];
   if(!options.length||names.length===1||new Set(names.map(s=>s.toLowerCase())).size!==names.length){this.error='Aggiungi almeno una frase e usa due o più nomi diversi oppure lascia i nomi vuoti.';return}
   this.order=names.length?Array.from({length:this.rounds},()=>shuffle([...names])).flat():Array(options.length).fill('Tocca a voi');
   this.deck=[];this.played=[];this.done=false;
   while(this.deck.length<this.order.length){
     const pack=shuffle([...options]);
     if(pack.length>1&&pack[0]===this.deck.at(-1))pack.push(pack.shift()!);
     this.deck.push(...pack);
   }
   this.step=0;
 }
 skip(){
   const next=this.deck.findIndex((v,i)=>i>this.step&&v!==this.deck[this.step]);
   if(next<0){
     if(this.step+1===this.order.length)this.done=true;else this.step++;
     return
   }
   [this.deck[next],this.deck[this.step]]=[this.deck[this.step],this.deck[next]];
 }
 advance(){this.played.push(this.deck[this.step]);if(this.step+1===this.order.length)this.done=true;else this.step++}
}
