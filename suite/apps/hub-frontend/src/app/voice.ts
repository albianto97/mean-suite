import {Component,Injectable,ViewEncapsulation,inject,signal,output,input} from '@angular/core';
import {Router,NavigationEnd} from '@angular/router';
import {UserStore} from './core/auth/user-store.service';
import {parseItalian} from './italian';

@Injectable({providedIn:'root'})
export class Drafts {
 private router=inject(Router);private users=inject(UserStore);
 private pending?:{key:string;text:string;uid:string;until:number;sourceKeys?:string[]};
 constructor(){this.router.events.subscribe(e=>{if(e instanceof NavigationEnd&&this.pending&&e.urlAfterRedirects.split(/[?#]/)[0].split('/')[1]!==this.pending.key)this.pending=undefined})}
 sources(){
   const p=this.pending;
   return p?.key==='spese'&&p.uid===this.users.get()?.sub&&p.until>Date.now()?p.sourceKeys:undefined
 }
 open(key:string,text='',route='',sourceKeys?:string[]){
   const uid=this.users.get()?.sub;if(!uid)return;
   this.pending={uid,key,text,sourceKeys,until:Date.now()+60000};
   void this.router.navigateByUrl(route||(key==='spese'?'/spese/movimenti/new':'/'+key))
 }
 take(key:string){
   const p=this.pending;if(!p||key!==p.key)return;
   this.pending=undefined;
   if(p.uid===this.users.get()?.sub&&p.until>Date.now())return p.text
   return undefined
 }
}
@Component({selector:'albi-voice',standalone:true,encapsulation:ViewEncapsulation.ShadowDom,
template:`<details (toggle)="!panel.open&&stop()" #panel [open]="opened()"><summary>🎙️ {{label()}}</summary>
<p>{{hint()}}</p>
<textarea #box rows="2" [value]="text()" (input)="text.set(box.value)" aria-label="Testo da verificare" placeholder="Scrivi o detta qui"></textarea>
@if(engine){<small>Il browser può inviare la voce al suo servizio di trascrizione. ALBI non salva l’audio.</small>
<button type="button" (click)="listening()?stop():start()">{{listening()?'Interrompi':'Avvia microfono'}}</button>}
@else{<small>Puoi dettare con il microfono della tastiera o scrivere qui.</small>}
<button type="button" [disabled]="listening()||!text().trim()" (click)="apply()">{{action()}}</button>
<p role="status">{{message()}}</p></details>`,
styles:[`:host{display:block;color:var(--suite-text);margin:10px 0;font:500 15px/1.45 system-ui}details{border-radius:18px;background:var(--suite-inset);padding:13px}summary{cursor:pointer;font-weight:700}textarea,button{box-sizing:border-box;font:inherit;background:var(--suite-surface);color:inherit;border:1px solid currentColor;border-radius:12px;padding:10px}textarea{width:100%;font-size:16px}button{margin:8px 6px 0 0;cursor:pointer}button:last-of-type{background:var(--suite-text);color:var(--suite-surface)}button:disabled{opacity:.55}small{display:block}p{margin:6px 0}`]})
export class Voice {
 label=input('Detta o scrivi');hint=input('Verifica il testo prima di compilare.');action=input('Prepara bozza');opened=input(false);
 result=output<string>();text=signal('');message=signal('');listening=signal(false);
 engine=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
 private session:any;
 apply(){try{parseItalian(this.text());this.message.set('Controlla i campi prima di salvare.');this.result.emit(this.text().trim())}catch(e:any){this.message.set(e.message)}}
 start(){
   try{
    const s=this.session=new this.engine();s.lang='it-IT';s.continuous=false;s.interimResults=false;
    s.onresult=(e:any)=>{if(this.session===s)this.text.set(e.results[0][0].transcript)};
    s.onerror=()=>{if(this.session===s)this.message.set('Dettatura non riuscita. Controlla i permessi o scrivi il testo.')};
    s.onend=()=>{if(this.session===s){this.listening.set(false);this.session=null}};
    this.message.set('');this.listening.set(true);s.start();
   }catch{this.listening.set(false);this.message.set('Microfono non disponibile. Scrivi il testo.')}
 }
 stop(){const s=this.session;this.session=null;this.listening.set(false);s?.abort()}
 ngOnDestroy(){this.stop()}
}
