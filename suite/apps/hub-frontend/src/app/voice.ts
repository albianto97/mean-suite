import {Component,Injectable,ViewEncapsulation,inject,signal,output,input} from '@angular/core';
import {Router,NavigationEnd} from '@angular/router';
import {UserStore} from './core/auth/user-store.service';
import {parseItalian} from './italian';

@Injectable({providedIn:'root'})
export class Drafts {
 private router=inject(Router);private users=inject(UserStore);
 private queue?:{uid:string,items:string[],until:number};
 remember(items:string[]){
   const uid=this.users.get()?.sub;
   this.queue=uid&&items.length?{uid,items,until:Date.now()+600000}:undefined
 }
 remaining(){
   const q=this.queue;
   if(!q||q.until<Date.now()||q.uid!==this.users.get()?.sub){this.queue=undefined;return []}
   return q.items
 }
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
<details><summary>Importa un vocale · Beta</summary>
<small>Fino a 30 secondi e 8 MB. Al primo utilizzo il browser scarica Whisper Tiny da Hugging Face (decine di MB). L’audio resta sul dispositivo. La trascrizione può sbagliare anche intere frasi. Rileggi nomi, date e importi.</small>
<input type="file" accept="audio/*" aria-label="Scegli vocale" #audio [disabled]="listening()"/>
<button type="button" [disabled]="listening()" (click)="transcribe(audio.files?.item(0))">Trascrivi sul dispositivo</button></details>
@if(engine||listening()){<small>Il browser può inviare la voce al suo servizio di trascrizione. ALBI non salva l’audio.</small>
<button type="button" (click)="listening()?stop():start()">{{listening()?'Interrompi':'Avvia microfono'}}</button>}
@else{<small>Puoi dettare con il microfono della tastiera o scrivere qui.</small>}
<button type="button" [disabled]="listening()||!text().trim()" (click)="apply()">{{action()}}</button>
<p role="status">{{message()}}</p></details>`,
styles:[`:host{display:block;color:var(--suite-text);margin:10px 0;font:500 15px/1.45 system-ui}details{border-radius:18px;background:var(--suite-inset);padding:13px}summary{cursor:pointer;font-weight:700}textarea,button{box-sizing:border-box;font:inherit;background:var(--suite-surface);color:inherit;border:1px solid currentColor;border-radius:12px;padding:10px}input{max-width:100%;margin-top:10px}details details{padding:10px 0}textarea{width:100%;font-size:16px}button{margin:8px 6px 0 0;cursor:pointer}button:last-of-type{background:var(--suite-text);color:var(--suite-surface)}button:disabled{opacity:.55}small{display:block}p{margin:6px 0}`]})
export class Voice {
 label=input('Detta o scrivi');hint=input('Verifica il testo prima di compilare.');action=input('Prepara bozza');opened=input(false);
 result=output<string>();text=signal('');message=signal('');listening=signal(false);
 engine=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
 private session:any;
 private worker?:Worker;
 private request=0;
 private timeout?:number;
 async transcribe(file?:File|null){
   if(!file||!file.size||file.size>8000000){this.message.set('Scegli un file audio fino a 8 MB.');return}
   const id=++this.request;
   this.listening.set(true);this.message.set('Lettura del vocale…');
   const fail=()=>{if(id===this.request){this.stop();this.message.set('Trascrizione non disponibile. Controlla rete, formato e memoria oppure scrivi il testo.')}};
   try{
     const ctx=new OfflineAudioContext(1,1,16000);
     const buffer=await ctx.decodeAudioData(await file.arrayBuffer());
     if(id!==this.request)return;
     if(buffer.duration>30){this.stop();this.message.set('Seleziona un vocale di massimo 30 secondi.');return}
     const samples=buffer.getChannelData(0).slice();
     this.message.set('Preparazione del modello locale…');
     const worker=this.worker=new Worker('/assets/transcribe.mjs',{type:'module'});
     this.timeout=window.setTimeout(fail,240000);
     worker.onerror=fail;
     worker.onmessage=({data})=>{
       if(id!==this.request)return;
       if(data.working){this.message.set('Trascrizione in corso…');return}
       if(!data.text){fail();return}
       this.stop();this.text.set(data.text);this.message.set('Rileggi e correggi il testo prima di procedere.')
     };
     worker.postMessage(samples,[samples.buffer]);
   }catch{fail()}
 }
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
 stop(){this.request++;clearTimeout(this.timeout);this.worker?.terminate();this.worker=undefined;const s=this.session;this.session=null;this.listening.set(false);s?.abort()}
 ngOnDestroy(){this.stop()}
}
