import {Drafts} from '../../voice';
import {single} from '../../launch';
import {Ease} from '../../ease';
import {installment} from './planning';
import {compareExpenses} from './compare';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../environments/environment';
import {UserStore} from '../../core/auth/user-store.service';
import {SpeseMovementFormComponent} from './spese-movement-form/spese-movement-form.component';
import {Component,inject,ViewEncapsulation} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {SpeseApiService} from '../../core/spese/spese-api.service';
import {SpeseExportService} from '../../core/spese/spese-export.service';
import {SpeseMovement as Move,SpeseSummaryResponse} from '../../core/spese/spese.models';

const iso=(date:Date)=>date.toISOString().slice(0,10);
const today=new Date().toLocaleDateString('sv-SE');
const months='Gennaio Febbraio Marzo Aprile Maggio Giugno Luglio Agosto Settembre Ottobre Novembre Dicembre'.split(' ');
const euro=new Intl.NumberFormat('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const income=(m:Move)=>m.priority.startsWith('Guadagno');
const cents=(m:Move)=>Math.round(m.amount*100);
const total=(list:Move[])=>list.reduce((v,m)=>v+cents(m),0);
const shift=(day:string,n:number)=>iso(new Date(Date.parse(day)+n*86400000));
function bucket(day:string,unit:string){
  if(unit==='Anni')return day.slice(0,4);
  if(unit==='Mesi')return day.slice(0,7);
  if(unit==='Settimane')return shift(day,-((new Date(day).getUTCDay()+6)%7));
  return day;
}
function label(key:string){
  const [y,m,d]=key.split('-');
  return d?d+'/'+m+'/'+y.slice(2):m?months[+m-1].slice(0,3)+' '+y.slice(2):y;
}
@Component({encapsulation:ViewEncapsulation.ShadowDom,standalone:true,imports:[CommonModule,FormsModule,RouterLink,SpeseMovementFormComponent],templateUrl:'./ledger.html',styleUrl:'./ledger.css'})
export class Ledger {
  private api=inject(SpeseApiService);
  exporter=inject(SpeseExportService);
  page=inject(ActivatedRoute).snapshot.routeConfig?.path || '';
  dashboard=!this.page||this.page==='dashboard';
  analysis=this.page==='analysis';
  annual=this.page==='summary';
  title=this.dashboard?'Dashboard':this.annual?'Riepilogo annuale':this.analysis?'Analisi':'Movimenti';
  today=today;
  weekday=new Date(today).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  year=+today.slice(0,4);
  month=+today.slice(5,7);
  months=months;
  years=Array.from({length:32},(_,i)=>this.year+1-i);
  unit='Mesi'; start=this.year+'-01-01'; end=today;
  query=''; priority=''; tab=0; selected=0; busy=true; error='';
  data:Move[]=[]; summary?:SpeseSummaryResponse;
  private archiveDraft=inject(Drafts);
  private account=inject(UserStore).get();
  canArchive=!single&&(this.account?.role==='admin'||this.account?.allowedProjects.includes('appunti'));
  warranty(m:Move){
    if(!this.canArchive||income(m))return;
    this.archiveDraft.open('appunti','warranty:'+JSON.stringify({id:m._id,title:m.description,date:m.date.slice(0,10),amount:m.amount,receipt:!!m.hasReceipt}))
  }
  income=income; cents=cents;
  ease=inject(Ease);
  money=(n:number)=> this.ease.state().privacy?'••••':(n<0?'− ':'')+'€ '+euro.format(Math.abs(n)/100);
  icon=(s:string)=>s.match(/^[^\p{L}\d\s]+/u)?.[0]||'🧾';
  clean=(s:string)=>s.replace(/^[^\p{L}\d]+/u,'');
  pay=(m:Move)=>m.notes?.match(/Pagamento: (.*)/)?.[1];
  date=(day:string)=>day.slice(0,10).split('-').reverse().join('/');
  principal=1000;duration=12;annualRate=0;cashStart=0;
  get loan(){return installment(this.principal,this.duration,this.annualRate)}
  get cashNet(){
    return this.data.filter(m=>m.date.startsWith(today.slice(0,7))&&m.date.slice(0,10)<=today&&this.pay(m)==='Contanti')
      .reduce((n,m)=>n+(income(m)?1:-1)*Math.round(m.amount*100),0)
  }
  get scheduled(){
    return this.data.filter(m=>m.date.slice(0,10)>today&&!income(m)).sort((a,b)=>a.date.localeCompare(b.date))
  }
  get nextOut(){return this.scheduled.filter(m=>m.date.startsWith(today.slice(0,7))).reduce((n,m)=>n+Math.round(m.amount*100),0)}
  monthsAhead=12;monthlySaving=100;starting=0;rate=0;
  offset=1;full=false;showAllCosts=false;
  comparison=compareExpenses([],today,1,false);
  compare(offset=this.offset,full=this.full){
    this.offset=offset;this.full=full;
    this.comparison=compareExpenses(this.data,this.today,offset,full);
  }
  projected=0;repeats:string[]=[];
  get capital(){
    const growth=Math.pow(1+Number(this.rate||0)/100,1/12);
    let balance=Number(this.starting||0);
    for(let i=0;i<Math.min(600,Math.max(0,Math.floor(this.monthsAhead)));i++)balance=balance*growth+Number(this.monthlySaving||0);
    return Math.round(balance*100);
  }
  insights(){
    this.compare();
    const day=+this.today.slice(-2),days=new Date(this.year,this.month,0).getDate();
    const actual=this.data.filter(m=>m.date.startsWith(this.today.slice(0,7))&&m.date.slice(0,10)<=this.today&&!income(m));
    this.projected=this.amount[0]-Math.round(total(actual)*days/day);
    const latest=new Map<string,Move[]>();
    for(const m of this.data.filter(m=>!income(m)).sort((a,b)=>b.date.localeCompare(a.date))){
      const a=latest.get(m.description)||[];
      if(a.length<3&&!a.some(x=>x.date.slice(0,7)===m.date.slice(0,7)))a.push(m);
      latest.set(m.description,a);
    }
    this.repeats=[];
    for(const [name,a] of latest)if(a.length===3&&a.every((m,i)=>m.date.startsWith(iso(new Date(Date.UTC(this.year,this.month-1-i,1))).slice(0,7)))&&Math.abs(cents(a[1])-cents(a[2]))<=1)
      this.repeats.push(name+' · '+this.money(cents(a[0]))+(a[0].amount>a[1].amount?' · aumento '+this.money(cents(a[0])-cents(a[1])):''));
  }
  amount=[0,0,0]; recent:Move[]=[];
  days:{day:string,items:Move[],net:number}[]=[];
  bars:{name:string,values:number[]}[]=[];
  categories:{name:string,value:number}[]=[];
  details:{category:string,values:number[],entries:{description:string,values:number[]}[]}[]=[];
  opened=new Set<string>();
  max=1;positive=1;
  private seq=0;
  constructor(){this.load()}
  load(){
    const seq=++this.seq;
    this.error='';this.checkedRows.clear();this.photo='';
    if(this.dashboard)this.http.get<{budgets:Ledger["budgets"]}>(this.base+'/budgets?year='+this.year).subscribe({next:r=>{this.budgets=r.budgets;this.report(this.monthList)},error:()=>this.status='Budget non disponibili'});
    if(this.analysis&&(this.start.length!==10||this.end.length!==10||this.start<'1900-01-01'||Date.parse(this.end)-Date.parse(this.start)>3660*86400000||this.start>this.end)){
      this.error='Verifica le date. Seleziona al massimo dieci anni dal 1900 in poi.';this.busy=false;return;
    }
    this.busy=true;
    const error=()=>{if(seq===this.seq){this.busy=false;this.error='Impossibile caricare i movimenti.'}};
    const done=(items:Move[])=>{if(seq===this.seq){this.data=items;this.busy=false;this.rebuild()}};
    if(this.annual){
      this.api.summary(this.year).subscribe({next:s=>{if(seq===this.seq){done(s.movements);this.summary={...s,analysis:[...s.analysis,...["Uscite incl. investimenti","Risparmio netto"].map((label,i)=>{const amounts=this.bars.map(b=>b.values[i+1]);const total=amounts.reduce((a,b)=>a+b,0)/100;return {label,values:amounts.map(v=>v/100),total,avg:Math.round(total*100/12)/100}})]}}},error});
    }else{
      this.api.listMovements(this.analysis?{from:this.start,to:this.end+'T23:59:59.999Z'}:this.dashboard?{}:{year:this.year,month:this.month||undefined})
        .subscribe({next:r=>done(r.movements),error});
    }
  }
  period(n:number){
    this.end=today;
    const d=new Date(today); d.setUTCDate(1);
    d.setUTCMonth(n===0?0:d.getUTCMonth()-n+1);
    this.start=iso(d);this.load();
  }
  rebuild(){
    const month=this.year+'-'+String(this.month).padStart(2,'0');
    const list=this.data.filter(m=>(!this.dashboard||m.date.startsWith(month))&&(!this.priority||m.priority===this.priority));
    this.recent=this.data.slice(0,10);
    const inc=total(list.filter(income)),out=total(list)-inc;
    this.amount=[inc,out,inc-out];if(this.dashboard){this.report(list);this.insights()}
    const byDay=new Map<string,Move[]>(),cats=new Map<string,number>(),groups=new Map<string,number[]>();
    const unit=this.annual?'Mesi':this.unit;
    if(this.annual||this.analysis){
      const end=this.annual?this.year+'-12-31':this.end;
      for(let day=this.annual?this.year+'-01-01':this.start;day<=end;){
        groups.set(bucket(day,unit),[0,0,0]);
        if(unit==='Mesi'||unit==='Anni'){
          const d=new Date(day);d.setUTCDate(1);d.setUTCMonth(unit==='Mesi'?d.getUTCMonth()+1:12);if(d.getUTCFullYear()>9999)break;day=iso(d);
        }else{if(day==='9999-12-31')break;day=shift(day,1)}
      }
    }
    for(const m of list){
      const day=m.date.slice(0,10),i=income(m)?0:1;
      const b=groups.get(bucket(day,unit));
      if(b){b[i]+=cents(m);b[2]=b[0]-b[1]}
      if(i)cats.set(m.category,(cats.get(m.category)||0)+cents(m));
      if(this.tab&&this.tab!==i+1)continue;
      if(![m.description,m.category,m.notes,this.date(day)].join(' ').toLowerCase().includes(this.query.trim().toLowerCase()))continue;
      if(!byDay.has(day))byDay.set(day,[]);
      byDay.get(day)!.push(m);
    }
    this.days=Array.from(byDay,([day,items])=>({day:day===today?'Oggi':day===shift(today,-1)?'Ieri':this.date(day),items,net:2*total(items.filter(income))-total(items)}));
    this.categories=Array.from(cats,([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
    this.bars=Array.from(groups,([key,values])=>({name:this.annual||(unit==='Mesi'&&groups.size<=12)?label(key).slice(0,3):label(key),values}));
    this.selected=Math.max(0,this.bars.map(b=>b.values.some(Boolean)).lastIndexOf(true));
    const values=this.bars.flatMap(b=>b.values);
    this.positive=values.reduce((a,b)=>Math.max(a,b),1);
    this.max=this.positive-values.reduce((a,b)=>Math.min(a,b),0);
    this.details=(this.summary?.sections||[]).filter(s=>s.priority.startsWith('Guadagno')===(this.tab===1))
      .flatMap(s=>s.rows.map(r=>({...r,entries:r.details})));
  }
  toggle(k:string){this.opened.has(k)?this.opened.delete(k):this.opened.add(k)}
  expand(all:boolean){this.opened=new Set(all?this.details.map(d=>d.category):[])}
  editing?:Move;
  private scrollY=0;
  duplicate=false;
  private http=inject(HttpClient);
  private base=environment.apiBaseUrl+'/api/spese';
  private pref='ledger.labels.'+inject(UserStore).get()?.sub;
  labels:Record<string,string>=JSON.parse(localStorage.getItem(this.pref)||'{}');
  personalize(category:string){
    const value=prompt('Icona e categoria su questo dispositivo. Lascia vuoto per ripristinare.',this.labels[category]||category);
    if(value===null)return;
    this.labels[category]=value.trim().slice(0,45);
    localStorage.setItem(this.pref,JSON.stringify(this.labels));
  }
  checkedRows=new Set<Move>();processing=false;status='';photo='';method='Carta';
  async bulk(remove=false){
    if(this.processing||!this.checkedRows.size||!confirm((remove?'Eliminare':'Aggiornare il pagamento per')+' '+this.checkedRows.size+' movimenti?'))return;
    this.processing=true;
    let ok=0;
    for(const m of [...this.checkedRows]){
      try{
        if(remove)await firstValueFrom(this.api.deleteMovement(m._id));
        else await firstValueFrom(this.api.updateMovement(m._id,{notes:'Pagamento: '+this.method+'\n'+(m.notes||'').replace(/^Pagamento: (Carta|Contanti|Conto)(?:\r?\n|$)/,'')}));
        ok++;
      }catch{}
    }
    this.status=ok+' su '+this.checkedRows.size+' completati.';
    this.processing=false;this.load()
  }
  async receipt(m:Move){
    try{this.photo=(await firstValueFrom(this.http.get<{receipt:string}>(this.base+'/movements/'+m._id+'/receipt'))).receipt}
    catch{this.error='Impossibile aprire lo scontrino.'}
  }
  monthList:Move[]=[];forecast=0;daily:number[]=[];stats:[string,number][]=[];yearsNet:[string,number][]=[];
  budgets:{category:string,month:number|null,limitAmount:number}[]=[];
  warnings:string[]=[];
  report(list:Move[]){
    this.monthList=list;
    const days=new Date(this.year,this.month,0).getDate();
    const daily=Array<number>(days).fill(0),values=new Map<string,number>(),years=new Map<string,number>();
    for(const m of list){
      const n=cents(m)*(income(m)?1:-1);
      daily[+m.date.slice(8,10)-1]+=n;
      values.set(m.description,(values.get(m.description)||0)+n);
    }
    for(const m of this.data)if(+m.date.slice(5,7)===this.month){
      const y=m.date.slice(0,4);years.set(y,(years.get(y)||0)+cents(m)*(income(m)?1:-1))
    }
    const elapsed=+today.slice(8);
    this.forecast=Math.round(daily.slice(0,elapsed).reduce((a,b)=>a+b,0)*days/elapsed);
    this.daily=daily;this.stats=[...values].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));this.yearsNet=[...years].sort();
    this.warnings=[];
    for(const b of this.budgets){
      if((b.month&&b.month!==this.month)||!b.limitAmount)continue;
      const used=total((b.month?list:this.data).filter(m=>!income(m)&&+m.date.slice(0,4)===this.year&&m.category===b.category));
      if(used>=80*b.limitAmount)this.warnings.push(b.category+' · '+Math.round(used/b.limitAmount)+'% del budget '+(b.month?'mensile':'annuale'));
    }
  }
  async pdf(){
    const {jsPDF}=await import('jspdf'),{autoTable}=await import('jspdf-autotable');
    const doc=new jsPDF();
    doc.text('ALBA | '+months[this.month-1]+' '+this.year,14,18);
    doc.setFontSize(11);doc.text('Risparmio '+(this.amount[2]/100).toFixed(2)+' EUR',14,26);
    autoTable(doc,{startY:32,head:[['Data','Descrizione','EUR']],body:this.monthList.map(m=>[this.date(m.date),m.description,(m.amount*(income(m)?1:-1)).toFixed(2)])});
    doc.save('ALBA-'+this.year+'-'+this.month+'.pdf')
  }
  edit(m:Move,copy=false){
    this.duplicate=copy;
    this.scrollY=window.scrollY;
    this.editing=m;
    window.scrollTo(0,0);
  }
  finish(saved:boolean){
    this.editing=undefined;
    if(saved)this.load();
    else requestAnimationFrame(()=>window.scrollTo(0,this.scrollY));
  }
  remove(m:Move){
    if(m.editable&&confirm('Eliminare questo movimento?'))this.api.deleteMovement(m._id).subscribe({next:()=>this.load(),error:()=>this.error='Eliminazione non riuscita.'});
  }
}
