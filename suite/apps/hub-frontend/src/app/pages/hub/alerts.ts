import {Install} from '../../install';
import {Component,inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../environments/environment';
@Component({selector:'albi-alerts',standalone:true,imports:[Install,CommonModule],template:`
<div class="studio"><div class="sheet"><h2>Avvisi sul dispositivo</h2>
<p>{{status}}</p><button [disabled]="busy" (click)="toggle()">{{active?'Disattiva su questo dispositivo':'Attiva notifiche push'}}</button>
<button *ngIf="active" [disabled]="busy" (click)="test()">Invia una prova</button>
<albi-install></albi-install></div></div>`,styles:['.studio{padding:10px 0}details{margin-top:14px}']})
export class Alerts {
 private api=inject(HttpClient); private url=environment.apiBaseUrl+'/api/devices';
 status='Ricevi promemoria anche a scheda chiusa. Usa un dispositivo personale.';active=false;busy=false;
 async ngOnInit(){if('serviceWorker' in navigator&&'PushManager' in window)this.active=!!await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()}
 async test(){
   this.busy=true;
   try{await firstValueFrom(this.api.post(this.url+'/test',{}));this.status='Prova richiesta. Controlla gli avvisi del dispositivo.'}
   catch{this.status='Disattiva e riattiva le notifiche su questo dispositivo.'}
   finally{this.busy=false}
 }
 async toggle(){
  this.busy=true;
  try{
   if(!('serviceWorker' in navigator)||!('PushManager' in window))throw Error('Usa HTTPS e un browser compatibile.');
   const reg=await navigator.serviceWorker.getRegistration('/');
   if(!reg?.active)throw Error('Ricarica la pagina per completare l’installazione.');
   const sub=await reg.pushManager.getSubscription();
   if(sub){await firstValueFrom(this.api.delete(this.url,{body:{endpoint:sub.endpoint}}));await sub.unsubscribe();this.active=false;this.status='Avvisi push disattivati.';return}
   const {key}=await firstValueFrom(this.api.get<{key:string}>(this.url));
   if(!key)throw Error('Chiavi push non configurate sul server. Gli avvisi interni restano disponibili.');
   const fresh=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   try{await firstValueFrom(this.api.post(this.url,fresh.toJSON()))}catch{await fresh.unsubscribe();throw Error('Servizio push non supportato.')}
   this.active=true;this.status='Avvisi push attivi per questo account. Disattivali prima di cambiare account.';sessionStorage.removeItem('notes-alerts')
  }catch(e:any){this.status=e.message||'Verifica i permessi del dispositivo.'}finally{this.busy=false}
 }
}
