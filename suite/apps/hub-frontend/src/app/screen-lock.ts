import {Component,Injectable,inject,signal,effect,ViewEncapsulation} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {UserStore} from './core/auth/user-store.service';
import {AuthService} from './core/auth/auth.service';
import {environment} from '../environments/environment';

@Injectable({providedIn:'root'})
export class ScreenLock{
 users=inject(UserStore);
 enabled=signal(false);locked=signal(false);
 key='';generation=0;
 constructor(){
   effect(()=>{
     const uid=this.users.user()?.sub;
     const key=uid?'albi.shield.'+uid:'';
     if(key===this.key)return;
     this.key=key;
     const on=!!key&&localStorage.getItem(key)==='on';
     this.enabled.set(on);this.locked.set(on);this.generation++
   });
   document.addEventListener('visibilitychange',()=>{if(document.hidden)this.engage()});
   window.addEventListener('pagehide',()=>this.engage());
 }
 toggle(){
   if(!this.key||this.locked())return;
   localStorage.setItem(this.key,this.enabled()?'off':'on');this.enabled.update(v=>!v)
 }
 engage(){
   if(!this.enabled()||this.locked())return;
   const closeDialogs=(root:Document|ShadowRoot)=>{root.querySelectorAll('dialog[open]').forEach(d=>(d as HTMLDialogElement).close());root.querySelectorAll('*').forEach(el=>{if(el.shadowRoot)closeDialogs(el.shadowRoot)})};closeDialogs(document);
   this.generation++;this.locked.set(true)
 }
}
@Component({standalone:true,selector:'albi-lock',imports:[FormsModule],encapsulation:ViewEncapsulation.ShadowDom,
template:`<section role="dialog" aria-modal="true" aria-label="Suite bloccata"><form (ngSubmit)="open(false)">
<small>ALBI SUITE</small><h1>Schermo bloccato</h1>
<button type="button" [disabled]="busy" (click)="open(true)">Usa la passkey</button>
<label>Password
<input autocomplete="current-password" type="password"
 name="unlock" [(ngModel)]="password"></label>
<label>Codice se richiesto<input name="code" [(ngModel)]="code" autocomplete="one-time-code"></label>
<button [disabled]="!password || busy">Sblocca</button>
<button type="button" [disabled]="busy" (click)="exit()">Esci dall’account</button><p role="status">{{error}}</p>
</form></section>`,
styles:[`:host{position:fixed;inset:0;z-index:2147483647;overflow:auto;background:var(--suite-canvas);color:var(--suite-text)}section{min-height:100%;display:grid;place-items:center}form{width:min(80vw,340px);padding:22px;border-radius:26px;background:var(--suite-surface)}input,button{box-sizing:border-box;width:100%;padding:14px;margin:6px 0 14px;border:none;border-radius:14px;font:inherit;background:var(--suite-inset);color:inherit}button{background:var(--suite-text);color:var(--suite-surface);cursor:pointer}`]})
export class LockPanel{
 lock=inject(ScreenLock);auth=inject(AuthService);http=inject(HttpClient);
 busy=false;error='';password='';code='';
 post(path:string,body:object){return firstValueFrom(this.http.post<any>(environment.apiBaseUrl+'/api/auth/secure/'+path,body))}
 async open(passkey:boolean){
   const version=this.lock.generation;
   this.busy=true;
   try{
     let result;
     if(passkey){
       const {startAuthentication}=await import('@simplewebauthn/browser');
       const {id,options}=await this.post('unlock-start',{});
       const response=await startAuthentication({optionsJSON:options});
       result=await this.post('unlock-end',{id,response})
     }else{
       const {password,code}=this;
       result=await this.post('manage',{action:'unlock',password,code});
     }
     if(result.ok&&version===this.lock.generation&&!document.hidden)this.lock.locked.set(false)
   }catch{this.error='Verifica non riuscita. Controlla la rete e le credenziali.'}
   finally{this.busy=false;this.password='';this.code=''}
 }
 exit(){this.auth.logout().subscribe({next:()=>location.replace('/login'),error:()=>this.error='Riconnettiti per uscire.'})}
}
