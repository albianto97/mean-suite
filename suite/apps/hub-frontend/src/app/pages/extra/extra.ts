import {Component,inject,OnDestroy} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute} from '@angular/router';
import {environment} from '../../../environments/environment';
interface Ranked {
 name:string; index:number; average:number; played:number; wins:number;
 opponents:number; provisional:boolean; position?:number;
}
@Component({standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./extra.html',styleUrls:['./extra.css']})
export class ExtraPage implements OnDestroy{
 key=inject(ActivatedRoute).snapshot.data['key'] as string;
 http=inject(HttpClient);
 api=environment.apiBaseUrl+'/api/'+this.key+'/';
 data:any={};error='';busy=false;msg='';
 title='';emails='';total:number|null=null;date='';days=7;artistText='';artistChoices:Record<string,string[]>={};
 year='';type='single';code='';food='';product='';qty=1;expiry='';camera=false;controls?:{stop:()=>void};dead=false;
 mode:'index'|'average'|'elo'='index';
 groups:Ranked[][]=[];
 selectRanking(mode:'index'|'average'|'elo'){
  this.mode=mode;
  if(mode==='elo'){this.groups=[];return}
  this.groups=(this.data.groups||[]).map((group:Ranked[])=>{
   const sorted=[...group].sort((a,b)=>Number(a.provisional)-Number(b.provisional)
     || b[mode]-a[mode] || a.name.localeCompare(b.name,'it'));
   let position=0;
   return sorted.map((r,i)=>{
    if(r.provisional)return {...r,position:undefined};
    if(!i || r[mode]!==sorted[i-1][mode])position=i+1;
    return {...r,position};
   });
  });
 }
 number(value:number,digits:number){
  return value.toLocaleString('it-IT',{minimumFractionDigits:digits,maximumFractionDigits:digits});
 }
 constructor(){this.load()}
 ngOnDestroy(){this.dead=true;this.stop()}
 fail=(e:any)=>{this.error=e.error?.message||e.error?.error||'Controlla i dati e i permessi.';this.busy=false}
 load(){
  this.busy=true;this.error='';
  if(this.key==='pingpong'){this.groups=[];this.data={years:this.data.years}}
  const path=this.key==='pingpong'?'seasons?type='+this.type+'&year='+this.year:'extra';
  this.http.get<any>(this.api+path).subscribe({next:r=>{
    this.busy=false;this.data=r;
    if(this.key==='pingpong')this.selectRanking(this.mode);
    if(this.key==='sanremo'){
      if(!this.artistText)this.artistText=r.artists.join(', ');
      for(const l of r.leagues)this.artistChoices[l._id]=l.picks.find((p:any)=>p.userId===r.me)?.order||['','',''];
    }
    if(this.key==='frigo'&&this.code)this.lookup();
  },error:this.fail});
 }
 change(path:string,body:any,method='POST',msg='Salvato'){
  if(this.busy)return;
  this.busy=true;this.msg=this.error='';
  this.http.request(method,this.api+path,{body}).subscribe({next:()=>{
   this.title=this.emails=this.date='';this.total=null;this.msg=msg;this.load()
  },error:this.fail})
 }
 remove(path:string){if(confirm('Eliminare definitivamente?'))this.change('extra/'+path,{},'DELETE','Eliminato')}
 split(s:string){return s.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean)}
 gift(){this.change('extra',{title:this.title,emails:this.split(this.emails),total:Math.round((this.total||0)*100)})}
 euro(n:number){return (n/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'})}
 paid(g:any){return g.parts.reduce((n:number,p:any)=>n+(p.paid?p.share:0),0)}
 league(){this.change('extra',{name:this.title,emails:this.split(this.emails),artists:this.split(this.artistText)})}
 vote(l:any,action:string){
   if(action!=='pick'&&!confirm('La lega sarà chiusa e i pronostici diventeranno visibili ai partecipanti. Confermi?'))return;
   this.change('extra/'+l._id,{action,order:this.artistChoices[l._id]})
 }
 undo(m:any){if(confirm('Annullare '+m.teams.join(' contro ')+' e ricalcolare Elo, statistiche e classifiche?'))this.change('matches/'+m.id,{},'DELETE','Classifiche aggiornate')}
 get foods(){return (this.data.products||[]).filter((p:any)=>!this.food||p.name.toLowerCase().includes(this.food.toLowerCase()))}
 lookup(){
   this.food=(this.data.codes||[]).find((c:any)=>c.code===this.code)?.name||'';
   this.product=this.food?this.foods[0]?._id||'':'';
 }
 stop(){this.camera=false;this.controls?.stop()}
 async scan(video:HTMLVideoElement){
  this.camera=true;this.error='';
  try{
   const {BrowserMultiFormatReader}=await import('@zxing/browser');
   if(this.dead||!this.camera)return;
   this.controls=await new BrowserMultiFormatReader().decodeFromConstraints({video:{facingMode:{ideal:'environment'}}},video,(r,_,control)=>{
     if(r&&/^\d{8,14}$/.test(r.getText())){this.code=r.getText();this.lookup();control.stop();this.camera=false}
   });
   if(this.dead||!this.camera)this.stop()
  }catch{this.stop();this.error='Fotocamera non disponibile. Consenti l’accesso su HTTPS o inserisci il codice.'}
 }
 addFood(){
  if(!this.food||!this.expiry){this.error='Indica nome e scadenza.';return}
  this.change('products',{name:this.food,expiryDate:this.expiry,quantity:this.qty,unit:'pz'},'POST','Prodotto aggiunto')
 }
 get recipes(){
  const today=new Date();today.setHours(0,0,0,0);
  const items=(this.data.products||[]).filter((p:any)=>p.quantity>0&&Date.parse(p.expiryDate)>=+today).sort((a:any,b:any)=>Date.parse(a.expiryDate)-Date.parse(b.expiryDate));
  const options:[string,RegExp,string][]=[
   ['Frittata di verdure',/uov|zucchin|spinac|cipoll/,'Salta le verdure a pezzetti, unisci le uova sbattute e cuoci la frittata su entrambi i lati.'],
   ['Crostoni al forno',/pane|mozzarella|pomodor|formagg/,'Tosta il pane, aggiungi pomodoro e formaggio e ripassa in forno fino a doratura.'],
   ['Crema di verdure',/carot|patat|zucc|porro|broccol|cavol/,'Taglia le verdure, cuocile nel brodo e frulla. Servi con crostini e olio.'],
   ['Pasta al salto',/pasta|spinac|pesto|pomodor|ricotta/,'Cuoci la pasta e saltala con le verdure cotte. Manteca con ricotta o pesto.'],
   ['Tortino alla frutta',/latte|banana|mel[ae]|yogurt|farina/,'Mescola frutta tagliata, farina, lievito e latte o yogurt. Cuoci in forno a 180 °C fino a cottura completa.'],
   ['Insalata di legumi',/cec[ih]|fagiol|lenticch|tonno|mais/,'Mescola i legumi già cotti con mais e tonno. Condisci con olio e limone.']
  ];
  return options.map(([name,re,how])=>({name,how,foods:items.filter((x:any)=>re.test(x.name.toLowerCase()))})).filter(x=>x.foods.length).sort((a,b)=>Date.parse(a.foods[0].expiryDate)-Date.parse(b.foods[0].expiryDate)).slice(0,4)
 }
}
