import {Component,ViewEncapsulation,inject,OnDestroy} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../environments/environment';
import {UserStore} from '../../core/auth/user-store.service';
import {single} from '../../launch';
import {Tool,tools,Book,Content,Row,money,balances,renew} from './data';
import {Sections} from '../../sections';

const config:Record<Tool,string[]>={
 dividi:['Viaggio o gruppo','Spesa','Importo €','Chi ha pagato'],
 garage:['Veicolo','Operazione','Costo €','Officina o distributore','Contachilometri','Litri','Rifornimento|Manutenzione|Bollo|Assicurazione|Revisione'],
 casa:['Abitazione','Attività','Costo €','Responsabile','','','Turno|Bolletta|Manutenzione|Pulizie'],
 abbonamenti:['Gruppo di servizi','Servizio','Costo €','Fornitore','','Giorni di preavviso','Mensile|Annuale|Trimestrale|Settimanale'],
 ricette:['Menu','Ricetta','','','Porzioni','','Colazione|Pranzo|Cena|Merenda'],
 serate:['Serata','Proposta','Budget €','Luogo','','','Data|Attività|Gioco|Cena'],
 obiettivi:['Percorso','Obiettivo','Traguardo','Unità','Progresso','','Risparmio|Abitudine|Sport|Altro'],
 prestiti:['Registro','Oggetto o causale','Valore €','Persona','','','Prestato|Preso in prestito'],
 fantagruppo:['Campionato','Sfida','Punti','Partecipante','','','Pronostico|Risultato|Bonus|Penalità'],
 dadi:['Gruppo','Nome','',''],
 lista:['Lista','Prodotto','Prezzo unitario €','Supermercato','Quantità','','pz|kg|g|l|ml|confezioni']
};
const today=()=>new Date().toLocaleDateString('sv-SE');
const split=(s:string)=>s.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
const norm=(s:string)=>s.trim().toLowerCase();
function mix(list:string[]){
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list;
}
@Component({standalone:true,imports:[FormsModule,CommonModule,RouterLink],encapsulation:ViewEncapsulation.ShadowDom,
 templateUrl:'./book.html',styleUrls:['../segnapunti/score.css','./book.css']})
export class BookPage implements OnDestroy{
 private route=inject(ActivatedRoute);
 private http=inject(HttpClient);
 user=inject(UserStore).get()!;
 sections=inject(Sections);
 single=single;
 key=this.route.snapshot.data['key'] as Tool;
 url=environment.apiBaseUrl+'/api/'+this.key;
 info=tools[this.key];fields=config[this.key];types=this.fields[6]?.split('|')||[];
 list:Book[]=[];book?:Book;draft?:Row;error='';message='';busy=false;creating=false;
 title='';people='';email='';query='';money=money;balances=balances;today=today();
 pantry:{name:string,quantity:number,expiryDate:string}[]=[];fridgeReady=false;
 result='';timer=60;seconds=60;dice=2;sides=6;groups=2;interval?:number;names='';
 get totalExpenses(){return this.rows.filter(x=>x.type!=="Rimborso").reduce((v,r)=>v+r.amount,0)}
 get popular(){return this.rows.slice().sort((a,b)=>b.votes.length-a.votes.length)[0]}
 get action(){return this.key==="lista"?"Acquistato":this.key==="prestiti"?"Restituito":this.key==="abbonamenti"?"Disattiva":this.key==="fantagruppo"?"Assegna punti":"Completa"}
 toggle(r:Row){this.replace({...r,done:!r.done})}
 increase(r:Row){this.replace({...r,qty:r.qty+1,done:r.qty+1>=r.amount})}
 get rows(){return this.book?.content.rows||[]}
 get peopleNeeded(){return ['dividi','fantagruppo','casa'].includes(this.key)}
 get filtered(){return this.rows.filter(r=>norm([r.name,r.person,r.notes,r.type].join(' ')).includes(norm(this.query)))
   .sort((a,b)=>Number(a.done)-Number(b.done)||(a.date||'9999').localeCompare(b.date||'9999'))}
 get active(){return this.rows.filter(x=>!x.done)}
 get annual(){return this.active.reduce((v,r)=>v+r.amount*({Mensile:12,Annuale:1,Trimestrale:4,Settimanale:52}[r.type]||1),0)}
 get ranking(){
   const stats=new Map<string,number>();
   for(const r of this.rows)if(r.type!=='Pronostico'||r.done)stats.set(r.person,(stats.get(r.person)||0)+r.amount*(r.type==='Penalità'?-1:1));
   return [...stats].sort((a,b)=>b[1]-a[1]);
 }
 get total(){return this.active.reduce((v,r)=>v+r.amount*(this.key==='lista'?r.qty:1),0)}
 get consumption(){
   const petrol=this.rows.filter(r=>r.type==='Rifornimento'&&r.qty>0).sort((a,b)=>a.qty-b.qty);
   const distance=petrol.length>1?petrol.at(-1)!.qty-petrol[0].qty:0;
   return distance?petrol.slice(1).reduce((a,r)=>a+r.extra,0)*100/distance:0;
 }
 constructor(){
  if(this.key!=='dadi')void this.load();
  if(this.key==='ricette'&&(this.user.role==='admin'||this.user.allowedProjects.includes('frigo')))
    this.http.get<{products:{name:string,quantity:number,expiryDate:string}[]}>(environment.apiBaseUrl+'/api/frigo/products').subscribe({next:r=>{
      this.pantry=r.products.filter(p=>p.quantity>0&&p.expiryDate.slice(0,10)>=this.today);
      this.fridgeReady=true;
    },error:()=>this.message='Frigo non raggiungibile.'});
 }
 home(){this.draft=undefined;this.creating=!this.list.length;this.error=this.query=this.message='';window.scrollTo(0,0)}
 select(book:Book){this.book=book;this.home()}
 async run(fn:()=>Promise<void>){
   if(this.busy)return;
   this.busy=true;this.error=this.message='';
   try{await fn()}catch(e:any){this.error=e.error?.error||'Operazione non riuscita. Controlla la connessione.'}
   finally{this.busy=false}
 }
 load(){return this.run(async()=>{
   this.list=await firstValueFrom(this.http.get<Book[]>(this.url));
   this.book=this.list.find(b=>b.id===(this.book?.id||this.route.snapshot.queryParamMap.get('lista')))||this.list[0];this.home();
 })}
 create(){
   const people=split(this.people);
   if(!this.title.trim()||this.key==='dividi'&&people.length<2){this.error='Inserisci un titolo e, per le spese, almeno due nomi.';return}
   return this.run(async()=>{
     const content:Content={name:this.title.trim(),people,rows:[]};
     const b=await firstValueFrom(this.http.post<Book>(this.url,{content}));
     this.list.push(b);this.select(b);this.title=this.people='';
   });
 }
 change(rows:Row[]){
   const b=this.book!;
   return this.run(async()=>{
    const result=await firstValueFrom(this.http.put<Book>(this.url+'/'+b.id,{revision:b.revision,content:{...b.content,rows}}));
    Object.assign(b,result);this.draft=undefined;this.message='Salvato';this.query='';
   });
 }
 edit(row?:Row){
   const people=this.book!.content.people;
   this.error=this.message='';
   this.draft=row?structuredClone(row):{id:crypto.randomUUID(),name:'',person:people[0]||'',date:this.key==='lista'?'':today(),
     amount:0,qty:['ricette','lista'].includes(this.key)?1:0,extra:0,type:this.types[0]||'',done:false,notes:'',weights:people.map(()=>1),votes:[]};
   window.scrollTo(0,0);
 }
 save(){
   const r=this.draft!;
   if(!r.name.trim()||[r.amount,r.extra,r.qty,...r.weights].some(n=>!Number.isFinite(n)||n<0)||
     (['dividi','obiettivi'].includes(this.key)&&r.amount<=0)||
     (['lista','ricette'].includes(this.key)&&!r.qty)||(['prestiti','fantagruppo'].includes(this.key)&&!r.person.trim())||
     (this.key==='garage'&&r.type==='Rifornimento'&&(!r.extra||!r.qty))||
     (this.key==='dividi'&&!r.weights.some(x=>x>0))||
     (['serate','abbonamenti'].includes(this.key)&&!r.date)){
      this.error='Verifica titolo, importi, quantità, date e partecipanti.';return;
   }
   if(this.key==='dividi')r.amount=Math.round(r.amount*100)/100;
   this.replace(r);
 }
 replace(r:Row){return this.change([r,...this.rows.filter(x=>x.id!==r.id)])}
 remove(r:Row){if(r.type==='Rimborso'&&!confirm('Questa operazione cambia solo il saldo del gruppo. Eventuali movimenti personali vanno corretti in Spese. Continuare?'))return;
 if(confirm('Rimuovere “'+r.name+'”?'))void this.change(this.rows.filter(x=>x.id!==r.id))}
 access(revoke=false){
   const b=this.book!;
   if(!confirm(revoke?'Revocare tutti gli accessi a questa raccolta?':'Condividere tutte le voci e le note con '+this.email+'? Potrà modificarle se abilitato.'))return;
   return this.run(async()=>{
     Object.assign(b,await firstValueFrom(this.http.post<Book>(this.url+'/'+b.id+'/access',{email:this.email.trim(),revoke,revision:b.revision})));
     this.email='';this.message='Accessi aggiornati.';
   });
 }
 archive(){
   const b=this.book!;
   if(!confirm('Archiviare la raccolta e rimuoverla dalla vista di tutti?'))return;
   return this.run(async()=>{
    await firstValueFrom(this.http.post(this.url+'/'+b.id+'/archive',{revision:b.revision}));
    this.list=this.list.filter(x=>x!==b);this.book=this.list[0];this.home();
   });
 }
 paid(from:string,to:string,amount:number){
   const b=this.book!;
   if(!confirm('Sei '+from+' e hai già pagato '+money(amount)+' a '+to+'? Il saldo verrà aggiornato e verrà salvata una sola uscita nelle tue Spese.'))return;
   return this.run(async()=>{
     Object.assign(b,await firstValueFrom(this.http.post<Book>(this.url+'/'+b.id+'/settle',{from,to,amount,revision:b.revision})));
     this.message='Saldo aggiornato e uscita salvata in Spese · Cointestate.';
   });
 }
 settle(from:string,to:string,amount:number){
   const people=this.book!.content.people;
   if(!confirm('Aggiorna solo il gruppo, senza registrare movimenti personali. Confermi che '+from+' ha già restituito '+money(amount)+' a '+to+'?'))return;
   void this.replace({id:crypto.randomUUID(),name:'Rimborso a '+to,person:from,type:'Rimborso',date:today(),amount,weights:people.map(p=>Number(p===to)),qty:0,extra:0,notes:'',votes:[],done:false});
 }
 vote(r:Row){
   const me=this.user.sub;
   this.replace({...r,votes:r.votes.includes(me)?r.votes.filter(v=>v!==me):[...r.votes,me]});
 }
 next(r:Row){
   if(r.type==='Settimanale'){
    const d=new Date(r.date);d.setUTCDate(d.getUTCDate()+7);this.replace({...r,date:d.toISOString().slice(0,10)});
   }else this.replace({...r,date:renew(r.date,r.type==='Annuale'?12:r.type==='Trimestrale'?3:1)});
 }
 cancelBy(r:Row){return new Date(Date.parse(r.date)-Math.floor(r.extra)*86400000).toLocaleDateString('it-IT',{timeZone:'UTC'})}
 best(r:Row){return this.rows.filter(x=>norm(x.name)===norm(r.name)&&x.type===r.type&&x.amount>0).sort((a,b)=>a.amount-b.amount)[0]}
 missing(r:Row){return split(r.person).filter(n=>!this.pantry.some(p=>norm(p.name)===norm(n)))}
 async shopping(r:Row){
   const names=this.missing(r);
   if(!names.length)return;
   await this.run(async()=>{
     const rows=names.map(name=>({id:crypto.randomUUID(),name,date:'',amount:0,qty:1,extra:0,type:'pz',person:'',notes:'',done:false,weights:[],votes:[]}));
     await firstValueFrom(this.http.post(environment.apiBaseUrl+'/api/lista',{content:{name:r.name,rows,people:[]}}));
     this.message='Lista creata in Lista della spesa.';
   });
 }
 nextPerson(r:Row){
   const team=this.book!.content.people;
   this.replace({...r,person:team[(team.indexOf(r.person)+1)%team.length]});
 }
 draw(kind:string){
   this.error='';
   const people=mix(split(this.names));
   if(kind==='dice'){
     if(!Number.isInteger(this.dice)||this.dice<1||this.dice>12||!Number.isInteger(this.sides)||this.sides<2||this.sides>100)return this.error='Scegli da 1 a 12 dadi con 2–100 facce.';
     const res=Array.from({length:this.dice},()=>1+Math.floor(Math.random()*this.sides));
     this.result=res.join(' + ')+' = '+res.reduce((a,b)=>a+b,0);
   }else if(!people.length)this.error='Inserisci i nomi.';
   else if(kind==='first')this.result='Inizia '+people[0];
   else if(!Number.isInteger(this.groups)||this.groups<2||this.groups>people.length)this.error='Controlla il numero di squadre.';
   else this.result=Array.from({length:this.groups},(_,i)=>'Squadra '+(i+1)+' · '+people.filter((_,k)=>k%this.groups===i).join(', ')).join('\n');
   return;
 }
 start(){this.stop();if(!Number.isInteger(this.seconds)||this.seconds<1||this.seconds>3600){this.error='Scegli da 1 a 3600 secondi.';return}
  this.timer=this.seconds;this.interval=window.setInterval(()=>{if(--this.timer<=0){this.stop();navigator.vibrate?.(200);this.result='Tempo scaduto!'}},1000)}
 stop(){clearInterval(this.interval);this.interval=undefined}
 exportBook(){
   if(!this.book)return;
   const content=structuredClone(this.book.content);
   const rows=content.rows.map(({votes,...row})=>({...row,voteCount:votes.length}));
   const data={app:this.key,exportedAt:new Date(),...content,rows};
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
   link.download='ALBI-'+this.key+'-'+today()+'.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 ngOnDestroy(){this.stop()}
}
