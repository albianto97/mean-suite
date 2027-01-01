import {BackButton} from '../ui/back';
import {StatusComponent} from '../runtime';
import {Component,inject,signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../environments/environment';
@Component({standalone:true,imports:[BackButton,StatusComponent,CommonModule,FormsModule],template:`
<main class="studio"><albi-back/><h1>Sicurezza e dispositivi</h1><albi-status></albi-status>
<details class="sheet"><summary>Cestino · {{trash.length}} elementi</summary>
<p>Recupera entro 30 giorni appunti, movimenti, voci di legenda, prodotti ed eventi. Condivisioni del frigo e prenotazioni dei regali vanno ricreate.</p>
@for(i of trash;track i._id){<article><b>{{i.title}}</b><p>{{i.projectKey}} · fino al {{i.expiresAt|date:'dd/MM/yyyy'}}</p>
<button (click)="recover(i._id)">Ripristina</button><button (click)="recover(i._id,true)">Elimina definitivamente</button></article>}
@if(last){<p>Backup cifrato più recente · {{last|date:'dd/MM/yyyy HH:mm'}}</p>}</details>
<p role="status" aria-live="polite">{{msg()}}</p>
<section class="sheet" *ngIf="codes.length"><h2>Conserva i codici di recupero</h2>
<p>Salvali adesso in un posto sicuro. Ciascuno funziona una volta al posto del codice dell’app.</p>
<code *ngFor="let c of codes">{{c}}</code><button (click)="codes=[]">Li ho salvati</button></section>
<ng-container *ngIf="data() as d">
<section class="sheet" *ngIf="setup;else methods"><h2>Collega l’app di autenticazione</h2>
<p>Scansiona il QR oppure inserisci la chiave nell’app. Non condividerla.</p>
<img [src]="setup.qr" alt="QR per configurare il secondo fattore"><code>{{setup.secret}}</code>
<label>Codice di 6 cifre<input autocomplete="one-time-code" inputmode="numeric" [(ngModel)]="code"></label>
<button class="chosen" [disabled]="busy()" (click)="run('confirm')">Conferma e chiudi le altre sessioni</button>
<button (click)="setup=null">Annulla</button></section>
<ng-template #methods><section class="sheet"><h2>Metodi di accesso</h2>
<p>Per modificare i metodi conferma la tua identità.</p>
<label>Password attuale<input type="password" [(ngModel)]="password" autocomplete="current-password"></label>
<label *ngIf="d.enabled">Codice nuovo dell’app o di recupero<input [(ngModel)]="code" autocomplete="one-time-code"></label>
<h3>Verifica in due passaggi · {{d.enabled?'Attiva':'Non attiva'}}</h3>
<p *ngIf="d.enabled">Codici di recupero rimasti · {{d.remaining}}</p>
<p *ngIf="!d.mfaReady">Chiave MFA_KEY da configurare sul server.</p>
<button [disabled]="busy()||(!d.mfaReady&&!d.enabled)" (click)="run(d.enabled?'disable':'setup')">{{d.enabled?'Disattiva 2FA':'Attiva 2FA'}}</button>
<h3>Passkey</h3><p>Usa il PIN, il volto o l’impronta del dispositivo. Se hai attivato la 2FA ti servirà anche il codice.</p>
<button [disabled]="busy()" (click)="run('add')">Aggiungi passkey</button>
<div *ngFor="let k of d.keys" class="line"><span>{{k.created|date:'dd/MM/yy HH:mm'}} · {{k._id.slice(-6)}}</span><button [disabled]="busy()" (click)="run('remove',k._id)">Rimuovi</button></div>
<ng-container><h3>Google</h3><p>{{d.google?'Account collegato':d.googleReady?'Inserisci la password ALBI qui sopra, poi collega Google con lo stesso indirizzo email. Dai prossimi accessi potrai usare Accedi con Google.':'Accesso Google in attesa di configurazione. Puoi usare una passkey.'}}</p>
<button [disabled]="busy()||(!d.googleReady&&!d.google)" (click)="run(d.google?'unlink':'link')">{{d.google?'Scollega Google':'Collega Google'}}</button></ng-container>
</section></ng-template>
<section class="sheet" *ngIf="d.admin as admin">
<h2>Servizi della suite</h2>
<h3>Invio email</h3>
<ng-container *ngIf="admin.brevoReady; else soon">
<p>La prova sarà inviata al tuo indirizzo di amministratore.</p>
<button [disabled]="busy()" (click)="testMail()">Invia email di prova</button>
<p role="status">{{mailResult()}}</p>
</ng-container>
<ng-template #soon><p>Brevo · a breve disponibile</p></ng-template>
</section>
<section class="sheet"><h2>Sessioni attive</h2>
<button class="chosen" [disabled]="busy()||d.sessions.length<2" (click)="run('revoke','others')">Disconnetti le altre sessioni</button>
<div class="line" *ngFor="let s of d.sessions"><div><b>{{s.device}}</b><br>{{s.created|date:'dd/MM/yy HH:mm'}} · {{s.method}}</div>
<span *ngIf="s._id===d.current">In uso</span><button *ngIf="s._id!==d.current" [disabled]="busy()" (click)="run('revoke',s._id)">Disconnetti</button></div></section>
</ng-container></main>`,styles:[`.studio{max-width:650px;margin:auto;padding:20px 16px 140px}code{display:block;overflow-wrap:anywhere;letter-spacing:1px;padding:6px}img{width:220px;max-width:100%}h3{margin:22px 0 4px}p[role=status]:not(:empty){position:sticky;top:10px;z-index:5;padding:14px;background:#d9f9ee;color:#153a34;border-radius:16px}`]})
export class Security{
 http=inject(HttpClient);url=environment.apiBaseUrl+'/api/auth/secure';data=signal<any>(null);busy=signal(false);msg=signal('');password='';code='';setup:any;codes:string[]=[];
 mailResult=signal('');
 async testMail(){
  this.busy.set(true);this.mailResult.set('Invio in corso…');
  try{
   await firstValueFrom(this.http.post(environment.apiBaseUrl+'/api/admin/brevo-test',{}));
   this.mailResult.set('Brevo ha accettato il messaggio. Controlla la posta e lo spam.');
  }catch(e:any){this.mailResult.set(e.error?.error||'Invio non riuscito. Riprova tra un minuto.')}
  finally{this.busy.set(false)}
 }
 trash:any[]=[];last='';bin=environment.apiBaseUrl+'/api/trash';
 constructor(){this.load();this.listTrash()}
 listTrash(){this.http.get<any>(this.bin).subscribe(r=>{this.trash=r.items;this.last=r.last})}
 recover(id:string,remove=false){
  if(remove&&!confirm('Eliminare definitivamente?'))return;
  (remove?this.http.delete(this.bin+'/'+id):this.http.post(this.bin+'/'+id+'/restore',{})).subscribe({next:()=>{this.listTrash();this.msg.set(remove?'Eliminato':'Ripristinato')},error:()=>this.msg.set('Operazione non riuscita. Controlla permessi o duplicati.')})
 }
 load(){this.http.get(this.url).subscribe({
  next:d=>this.data.set(d),
  error:e=>this.msg.set(e.userMessage||'Impossibile caricare le sessioni. Riprova tra poco.')
 })}
 post(path:string,body:any){return firstValueFrom(this.http.post<any>(this.url+'/'+path,body))}
 async run(action:string,key=''){
  if(['disable','unlink','remove','revoke'].includes(action)&&!confirm('Confermi la modifica?'))return;
  this.busy.set(true);this.msg.set('');
  try{
   if(action==='revoke')await this.post('revoke',{id:key});
   else if(action==='confirm'){const r=await this.post('confirm',{id:this.setup.id,code:this.code});this.codes=r.codes;this.setup=null}
   else{
    const r=await this.post('manage',{action,key,password:this.password,code:this.code});
    if(action==='setup'){this.setup=r;window.scrollTo(0,0);return}
    if(action==='link'){sessionStorage.setItem('oauth:'+r.state,r.verifier);location.assign(r.url);return}
    if(action==='add'){
     const {startRegistration}=await import('@simplewebauthn/browser');
     await this.post('add-end',{id:r.id,response:await startRegistration({optionsJSON:r.options})});
    }
    if(action==='disable')this.codes=[];
   }
   this.msg.set('Modifica salvata');this.load();
  }catch(e:any){this.setup=null;this.msg.set(e.userMessage||'Operazione annullata o dispositivo non compatibile.')}
  finally{this.code=this.password='';this.busy.set(false);window.scrollTo(0,0)}
 }
}
