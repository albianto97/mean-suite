import {Component,inject} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {environment} from '../../../environments/environment';

type Position={name:string,cost:number,value:number};
type Wallet={goals:{_id:string,name:string,target:number}[],_id:string,name:string,cash:number,positions:Position[],version:number,mine:boolean,partner:string,realized:number,log:{net?:number,split?:number,other?:string,kind:string,category?:string,label:string,amount:number,at:string,by:string}[]};

@Component({standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./wallet.html'})
export class WalletPage{
 private http=inject(HttpClient);
 private base=environment.apiBaseUrl+'/api/spese/wallets';
 transferTo=''; transferAmount=0;
 get wealth(){return this.list.reduce((sum,w)=>sum+w.cash+w.positions.reduce((n,p)=>n+p.value,0),0)}
 transfer(){
   const a=this.w,b=this.list.find(w=>w._id===this.transferTo);
   if(!a||!b||a===b||this.busy||!confirm('Trasferire '+this.euro(this.cents(this.transferAmount)??0)+' da '+a.name+' a '+b.name+'?'))return;
   this.busy=true;
   this.http.post(this.base+'/transfer',{from:a._id,to:b._id,amount:this.cents(this.transferAmount),first:a.version,second:b.version}).subscribe({
     next:()=>{this.busy=false;this.transferTo='';this.transferAmount=0;this.load()},
     error:()=>{this.busy=false;this.error='Giroconto non confermato. Aggiorna i saldi prima di riprovare.'}
   })
 }
 list:Wallet[]=[]; w?:Wallet; busy=false; error=''; note='';
 name=''; initial:number|null=0; amount:number|null=null; label=''; email=''; kind='Uscita';
 euro=(n:number)=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n/100);
 get assets(){return this.w?.positions.reduce((n,p)=>n+p.value,0)??0}
 get existing(){return ['Valuta','Vendi'].includes(this.kind)}
 goal='';target:number|null=null;sharePct=50;
 get trend(){return this.w?.log.filter(e=>e.net!=null).slice(-12)||[]}
 get peak(){return Math.max(1,...this.trend.map(x=>x.net||0))}
 category='';categories:string[]=[];
 constructor(){
  this.load();
  this.http.get<{legends:{category:string}[]}>(environment.apiBaseUrl+'/api/spese/legends').subscribe(r=>this.categories=[...new Set(r.legends.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'it')))
 }
 load(){
   this.busy=true;
   this.http.get<Wallet[]>(this.base).subscribe({next:list=>{
     this.list=list;this.select(list.find(x=>x._id===this.w?._id)||list[0]);this.busy=false;
   },error:this.fail});
 }
 select(w?:Wallet){this.category='';this.w=w;this.email=w?.partner||'';this.label='';this.amount=null;this.kind='Uscita';this.note=this.error=''}
 fail=(e:any)=>{this.busy=false;this.error=e.error?.message||'Operazione non riuscita. Riprova.'};
 save(body:object,create=false){
   if(this.busy)return;
   this.busy=true;this.error=this.note='';
   this.http.post<Wallet>(this.base+(create?'':'/'+this.w?._id),{...body,version:this.w?.version}).subscribe({next:w=>{
     if(create){this.list.push(w);this.name='';this.initial=0}
     else this.list=this.list.map(x=>x._id===w._id?w:x);
     this.select(w);this.busy=false;this.note='Modifiche salvate';
   },error:this.fail});
 }
 cents(num:number|null){return num==null?null:Math.round(num*100)}
 share(email:string){
  if(confirm(email?'Condividere saldo, investimenti e tutto lo storico con '+email+'? Potrà registrare operazioni.':'Revocare l’accesso al conto?'))this.save({kind:'Condividi',email});
 }
 record(){
  if(this.kind==='Vendi'&&!confirm('Chiudere tutta la posizione '+this.label+'?'))return;
  this.save({kind:this.kind,share:this.kind==='Uscita'?this.sharePct:50,category:['Entrata','Uscita'].includes(this.kind)?this.category:'',label:this.label,amount:this.cents(this.amount)});
 }
}
