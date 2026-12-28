import {Component, Injectable, inject, signal} from '@angular/core';
import {Health,health} from './health';
import {SocketService} from './core/socket/socket.service';

const meta=(name:string)=>document.querySelector<HTMLMetaElement>('meta[name="'+name+'"]')?.content;
@Injectable({providedIn:'root'})
export class Runtime {
 readonly version=meta('albi-version')||'1.0.0';
 readonly build=meta('albi-build');
 readonly state=signal<Health>('ready');
 readonly checking=signal(false);
 readonly update=signal(false);
 readonly warning=signal('');
 private later='';
 constructor(){
  window.addEventListener('offline',()=>this.state.set('offline'));
  window.addEventListener('online',()=>this.check());
  document.addEventListener('visibilitychange',()=>{
   if(!document.hidden)void this.check();
  });
  setInterval(()=>{if(!document.hidden)void this.check()},300000);
  void this.checkVersion();
 }
 async check(){
  if(this.checking())return;
  this.checking.set(true);
  try{
   const status=await health();
   this.state.set(status);
   if(status==='ready')void this.checkVersion();
  }finally{this.checking.set(false)}
 }
 async checkVersion(){
  if(!this.build || !navigator.onLine)return;
  try{
   const res=await fetch('/version.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
   if(!res.ok)return;
   const {build}=await res.json();
   if(typeof build==='string' && /^[a-f0-9]{16}$/.test(build)){
    this.update.set(build!==this.build && build!==this.later);
    this.latest=build;
   }
  }catch{ /* A version check must never interrupt an open form. */ }
 }
 private latest='';
 defer(){this.later=this.latest;this.update.set(false)}
 reload(){location.reload()}
 failure(status:number,write:boolean){
  if(write)this.warning.set('Operazione non confermata. Controlla i dati prima di riprovare.');
  if(!navigator.onLine)this.state.set('offline');
  else if([0,502,503,504].includes(status))this.state.set('server');
  void this.check();
 }
}

@Component({
 selector:'albi-status',standalone:true,
 template:`<section class="summary">
  <div><b>ALBI Suite · v{{r.version}}</b>
   <small>Server e database · {{labels[r.state()]}}</small>
   <small>Tempo reale · {{socket.connected()?'connesso':'non connesso'}}</small>
  </div>
  <button type="button" [disabled]="r.checking()" (click)="check()">{{r.checking()?'Controllo…':'Verifica'}}</button>
 </section>`,
 styles:[`
 .summary{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:14px 0}
 small{display:block;font-size:13px;margin-top:5px}
 .summary button{width:auto;min-height:44px;background:transparent;color:inherit;font-weight:650;border:1px solid currentColor;border-radius:12px;padding:10px 14px;cursor:pointer}
 `]
})
export class StatusComponent{
 r=inject(Runtime);
 socket=inject(SocketService);
 labels={ready:'operativi',server:'server non raggiungibile',database:'database non disponibile',offline:'dispositivo offline'};
 constructor(){void this.r.check()}
 async check(){
  await this.r.check();
  if(this.r.state()==='ready'&&!this.socket.connected())this.socket.retryConnection();
 }
}
