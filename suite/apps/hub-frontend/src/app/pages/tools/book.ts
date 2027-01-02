import {weekDates,groceriesForWeek} from './week';
import {Dish,dishes,portion} from './cookbook';
import {Voice,Drafts} from '../../voice';
import {parseItalian,groceries} from '../../italian';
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
@Component({standalone:true,imports:[Voice,FormsModule,CommonModule,RouterLink],encapsulation:ViewEncapsulation.ShadowDom,
 templateUrl:'./book.html',styleUrls:['../segnapunti/score.css','./book.css']})
export class BookPage implements OnDestroy{
  drafts=inject(Drafts);
  market=false;
  get auditServices(){
    const cutoff=new Date();cutoff.setDate(cutoff.getDate()-90);
    return this.active.filter(r=>!r.date||r.date<cutoff.toLocaleDateString('sv-SE'))
  }
  pendingText='';
  weekOffset=0;
  get days(){return weekDates(today(),this.weekOffset)}
  get weekPlan(){
    return this.days.map(date=>({date,today:date===today(),meals:this.rows.filter(r=>r.date===date)
      .sort((a,b)=>this.types.indexOf(a.type)-this.types.indexOf(b.type))}))
  }
  get shoppingWeek(){
    return groceriesForWeek(this.rows,this.days,this.fridgeReady?this.pantry.map(p=>p.name):[])
  }
  plan(date:string,row?:Row){
    this.edit();
    if(row)Object.assign(this.draft!,{name:row.name,qty:row.qty,notes:row.notes,type:row.type,person:row.person});
    Object.assign(this.draft!,{date});
    if(!row)this.draft!.type='Cena'
  }
  shopWeek(){
    if(this.canUse('lista')&&this.shoppingWeek.length)
      this.drafts.open('lista','menu-v1:'+JSON.stringify(this.shoppingWeek))
  }
  get suggestions(){
    const next=new Date();next.setDate(next.getDate()+5);
    const expiring=this.pantry.filter(p=>p.expiryDate.slice(0,10)<=next.toLocaleDateString('sv-SE'));
    return this.active.map(r=>({r,foods:expiring.filter(p=>split(r.person).some(ingredient=>norm(ingredient)===norm(p.name)))}))
     .filter(v=>v.foods.length).sort((a,b)=>this.missing(a.r).length-this.missing(b.r).length||b.foods.length-a.foods.length).slice(0,3)
  }
  recurring(r:Row){this.drafts.open('spese',JSON.stringify({name:r.name,date:r.date,amount:r.amount,sourceKey:'abbonamenti:'+this.book!.id+':'+r.id}),'/spese/ricorrenti')}
  savingPreview:number|null=null;
  loadSavings(){
   const d=new Date();
   this.http.get<{movements:{amount:number;priority:string}[]}>(environment.apiBaseUrl+'/api/spese/movements',{params:{year:d.getFullYear(),month:d.getMonth()+1}}).subscribe({
    next:r=>this.savingPreview=r.movements.reduce((v,m)=>v+(m.priority.startsWith('Guadagno')?1:-1)*Math.round(m.amount*100),0)/100,
    error:()=>this.error='Risparmio non disponibile.'
   })
  }
  useSavings(r:Row){
   if(!this.savingPreview||this.savingPreview<0)return;
   this.edit(r);this.draft!.qty=Math.round((r.qty+this.savingPreview)*100)/100
  }
  cooking?:Dish;steps:string[]=[];step=0;
 photo(d:Dish){const i=dishes.indexOf(d);return (i%3)*50+'% '+Math.floor(i/3)*50+'%'}
 startCooking(d:Dish,dialog:HTMLDialogElement){
   this.cooking=d;this.steps=d.method.split(/(?<=[.!?])\s+/);this.step=0;dialog.showModal()
 }
 servings=2;foodSearch='';portion=portion;
 urlFor(d:Dish){return 'https://ricette.giallozafferano.it/'+d.slug+'.html'}
 ingredients(d:Dish){return portion(d,this.servings).map(i=>i.name).join(', ')}
 inStock(d:Dish){return portion(d,2).filter(i=>this.pantry.some(p=>norm(p.name)===norm(i.name))).length}
 get kitchen(){
   return dishes.filter(d=>norm(d.name+' '+d.ingredients).includes(norm(this.foodSearch)))
     .sort((a,b)=>this.inStock(b)-this.inStock(a))
 }
 addDish(d:Dish){
   if(!this.book)return;
   this.edit();
   Object.assign(this.draft!,{name:d.name,type:d.type,qty:this.servings,person:this.ingredients(d),
     notes:portion(d,this.servings).map(i=>i.name+' · '+i.qty).join('\n')+'\n\n'+d.method+'\n\nAdattamento ALBA · '+this.urlFor(d)})
 }
 buy(r:Row){return this.replace({...r,done:true})}
  batch:ReturnType<typeof groceries>=[];
  canUse(k:string){return !this.single&&(this.user.role==='admin'||this.user.allowedProjects.includes(k))}
  dictate(raw:string){
    if(this.key==='lista'){this.market=false;if(raw.startsWith('menu-v1:')){
      try{
        const names:unknown=JSON.parse(raw.slice(8));
        if(Array.isArray(names)&&names.every(n=>typeof n==='string')){
          this.batch=names.map(name=>({name,qty:1,type:'pz'}));return
        }
      }catch{}
    }
    this.batch=groceries(raw);return}
    const p=parseItalian(raw);
    this.edit();const r=this.draft!;
    r.name=(p.text||raw).slice(0,100);r.amount=p.amount||0;r.date=p.date;r.notes=raw.slice(0,300);
    if(this.key==='garage'){
      r.qty=Number(raw.match(/(\d+)\s*(?:km|chilometri)/i)?.[1]||0);
      r.extra=Number(raw.match(/(\d+(?:[.,]\d+)?)\s*litri/i)?.[1]?.replace(',','.')||0)
    }
  }
  async addBatch(){
    if(!this.batch.length||this.busy)return;
    const additions:Row[]=[];
    for(const item of this.batch){
      if(!item.name.trim()||item.name.length>100||!Number.isFinite(item.qty)||item.qty<=0){this.error='Verifica quantità e nomi dei prodotti.';return}
      if(!this.active.some(r=>r.name.trim().toLowerCase()===item.name.trim().toLowerCase())&&!additions.some(r=>r.name.toLowerCase()===item.name.trim().toLowerCase()))
        additions.push({...item,name:item.name.trim(),id:crypto.randomUUID(),date:'',person:'',amount:0,extra:0,done:false,notes:'',weights:this.book!.content.people.map(()=>1),votes:[]})
    }
    if(!additions.length){this.error='Prodotti già presenti nella lista.';return}
    await this.change([...additions,...this.rows]);
    if(!this.error){this.message=additions.length+' prodotti aggiunti · '+(this.batch.length-additions.length)+' duplicati ignorati';this.batch=[]}
  }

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
 linked=new Set<string>();
 checking=false;
 private requestId=0;
 refreshLinks(){
   const request=++this.requestId;
   this.linked.clear();this.checking=false;
   if(!this.book||!this.canUse('spese')||!['lista','garage','abbonamenti','casa'].includes(this.key))return;
   this.checking=true;
   this.http.get<{keys:string[]}>(environment.apiBaseUrl+'/api/spese/linked/'+this.book.id).subscribe({
     next:r=>{if(request===this.requestId){this.linked=new Set(r.keys);this.checking=false}},
     error:()=>{if(request===this.requestId){this.checking=false;this.error='Impossibile verificare gli acquisti già registrati. Aggiorna la raccolta.'}}
   })
 }
 source(r:Row){
   const month=this.key==='abbonamenti'?':'+(r.date||this.today).slice(0,7):'';
   return [this.key,this.book!.id,r.id].join(':')+month
 }
 get unposted(){return this.rows.filter(r=>r.done&&r.amount>0&&!this.linked.has(this.source(r)))}
 sendCost(r?:Row){
   const rows=r?[r]:this.unposted;
   if(this.checking||!rows.length||rows.some(x=>this.linked.has(this.source(x))))return;
   const amount=r?Math.round(r.amount*(this.key==='lista'?r.qty:1)*100)/100:this.cartCost;
   const name=r?r.name:'Spesa '+this.book!.content.name;
   this.drafts.open('spese',JSON.stringify({amount,name,date:this.key==='abbonamenti'?r?.date:undefined}),'',rows.map(x=>this.source(x)))
 }
 get cartCost(){return this.unposted.reduce((sum,r)=>sum+Math.round(r.amount*r.qty*100),0)/100}
 get total(){return this.active.reduce((v,r)=>v+r.amount*(this.key==='lista'?r.qty:1),0)}
 get consumption(){
   const petrol=this.rows.filter(r=>r.type==='Rifornimento'&&r.qty>0).sort((a,b)=>a.qty-b.qty);
   const distance=petrol.length>1?petrol.at(-1)!.qty-petrol[0].qty:0;
   return distance?petrol.slice(1).reduce((a,r)=>a+r.extra,0)*100/distance:0;
 }
 private offlineKey(){return 'albi.pending.'+this.key+'.'+this.user.sub}
 queued?:Book;
 private activeUser=inject(UserStore);
 private sync=()=>{
   const q=this.queued;
   if(!q||this.busy||!navigator.onLine||this.activeUser.get()?.sub!==this.user.sub)return;
   void this.run(async()=>{
     const updated=await firstValueFrom(this.http.put<Book>(this.url+'/'+q.id,{revision:q.revision,content:q.content}));
     if(this.activeUser.get()?.sub!==this.user.sub)return;
     this.queued=undefined;localStorage.removeItem(this.offlineKey());
     this.list=this.list.map(b=>b.id===updated.id?updated:b);
     if(this.book?.id===updated.id)this.book=updated;
     this.message='Modifiche offline sincronizzate.'
   })
 };
 retry(){this.sync()}
 discardLocal(){
   if(!confirm('Eliminare le modifiche locali in attesa e ricaricare dal server?'))return;
   this.queued=undefined;localStorage.removeItem(this.offlineKey());void this.load()
 }
 constructor(){
  if(['ricette','lista'].includes(this.key)){
    try{const item=JSON.parse(localStorage.getItem(this.offlineKey())||'null');if(item?.mine&&!item.shared&&item?.content?.rows)this.queued=item}catch{}
    window.addEventListener('online',this.sync);
  }
  if(this.key!=='dadi')void this.load().then(()=>this.sync());
  if(this.key==='ricette'&&(this.user.role==='admin'||this.user.allowedProjects.includes('frigo')))
    this.http.get<{products:{name:string,quantity:number,expiryDate:string}[]}>(environment.apiBaseUrl+'/api/frigo/products').subscribe({next:r=>{
      this.pantry=r.products.filter(p=>p.quantity>0&&p.expiryDate.slice(0,10)>=this.today);
      this.fridgeReady=true;
    },error:()=>this.message='Frigo non raggiungibile.'});
 }
 home(){this.draft=undefined;this.creating=!this.list.length;this.error=this.query=this.message='';window.scrollTo(0,0)}
 select(book:Book){this.market=false;this.savingPreview=null;if(this.book)this.batch=[];this.book=book;this.home();this.refreshLinks()}
 async run(fn:()=>Promise<void>){
   if(this.busy)return;
   this.busy=true;this.error=this.message='';
   try{await fn()}catch(e:any){this.error=e.error?.error||'Operazione non riuscita. Controlla la connessione.'}
   finally{this.busy=false}
 }
 load(){return this.run(async()=>{
   this.list=await firstValueFrom(this.http.get<Book[]>(this.url));
   this.book=this.list.find(b=>b.id===(this.book?.id||this.route.snapshot.queryParamMap.get('lista')))||this.list[0];this.home();this.refreshLinks();
   if(this.queued){
    const q=this.queued;
    const target=this.list.find(b=>b.id===q.id);
    if(target&&target.revision===q.revision&&target.mine&&!target.shared)Object.assign(target,q);
   }
   const text=this.drafts.take(this.key);
   if(text!==undefined){
     if(this.key==='dividi'&&text){this.creating=true;this.title=text.slice(0,100);this.people='';return}
     if(!this.book){this.creating=true;this.pendingText=text;return}
     if(text)this.dictate(text);else this.edit()
   }
 })}
 create(){
   const people=split(this.people);
   if(!this.title.trim()||this.key==='dividi'&&people.length<2){this.error='Inserisci un titolo e, per le spese, almeno due nomi.';return}
   return this.run(async()=>{
     const content:Content={name:this.title.trim(),people,rows:[]};
     const b=await firstValueFrom(this.http.post<Book>(this.url,{content}));
     this.list.push(b);this.select(b);this.title=this.people='';
     if(this.pendingText){const raw=this.pendingText;this.pendingText='';this.dictate(raw)}
   });
 }
 undoData?:{book:string;revision:number;rows:Row[]};
 undo(){
   const previous=this.undoData;
   if(!previous||previous.book!==this.book?.id||this.book.revision!==previous.revision||this.busy)return;
   return void this.change(previous.rows,true)
 }
 duplicateRow(r:Row){this.edit({...r,id:crypto.randomUUID(),done:false,votes:[]})}
 change(rows:Row[],undoing=false){
   const b=this.book!;
   if(this.queued&&navigator.onLine){this.error='Sincronizza prima le modifiche locali.';return}
   if(!navigator.onLine&&['lista','ricette'].includes(this.key)&&b.mine&&!b.shared){
     if(this.queued&&(this.queued.id!==b.id||this.queued.revision!==b.revision)){this.error='Hai modifiche in attesa in un’altra versione o raccolta.';return}
     if(!this.queued&&!confirm('Salvare una copia in chiaro su questo dispositivo e sincronizzarla al ritorno della rete? Usa solo dispositivi personali.'))return;
     const q={...b,content:{...b.content,rows}};
     try{localStorage.setItem(this.offlineKey(),JSON.stringify(q))}catch{this.error='Spazio locale non disponibile.';return}
     this.queued=q;Object.assign(b,q);this.draft=undefined;this.undoData=undefined;
     this.message='Copia locale aggiornata.';return
   }
   return this.run(async()=>{
    const result=await firstValueFrom(this.http.put<Book>(this.url+'/'+b.id,{revision:b.revision,content:{...b.content,rows}}));
    this.undoData=undoing||this.key==='dividi'?undefined:{book:b.id,revision:result.revision,rows:structuredClone(b.content.rows)};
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
   if(!confirm(revoke?'Revocare tutti gli accessi a questa raccolta?':(this.key==='serate'?'Inviare un avviso in Serate e condividere tutte le voci':'Condividere tutte le voci')+' e le note con '+this.email+'? Potrà modificarle se abilitato.'))return;
   return this.run(async()=>{
     Object.assign(b,{notice:undefined},await firstValueFrom(this.http.post<Book>(this.url+'/'+b.id+'/access',{email:this.email.trim(),revoke,revision:b.revision})));
     this.email='';this.message=(b as Book & {notice?:string}).notice||(this.key==='serate'&&!revoke?'Accesso concesso e avviso inviato.':'Accessi aggiornati.');;
   });
 }
 archive(){
   const b=this.book!;
   if(!confirm('Archiviare la raccolta e rimuoverla dalla vista di tutti?'))return;
   return this.run(async()=>{
    await firstValueFrom(this.http.post(this.url+'/'+b.id+'/archive',{revision:b.revision}));
    this.list=this.list.filter(x=>x!==b);this.book=this.list[0];this.home();this.refreshLinks();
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
   link.download='ALBA-'+this.key+'-'+today()+'.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 ngOnDestroy(){window.removeEventListener('online',this.sync);this.stop()}
}
