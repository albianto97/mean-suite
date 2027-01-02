import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HubApiService } from '../../../core/hub/hub-api.service';

@Component({selector:'app-onboarding',standalone:true,imports:[RouterLink],templateUrl:'./onboarding.component.html',styleUrls:['./onboarding.component.css']})
export class OnboardingComponent {
  private api=inject(HubApiService);
  private router=inject(Router);
  current=signal(0);
  saving=false;
  error=false;
  steps=[
    {art:'deck',title:'Apri la tua prima app',text:'Dalla home scegli Le mie app. Tocca una scheda per entrare oppure usa i filtri per restringere la scelta.',hint:'Se leggi “Non disponibile”, chiedi l’accesso dalla scheda. Un amministratore riceverà la richiesta.'},
    {art:'spese',title:'Ritrova la strada',text:'Apri Spese e scegli Dashboard. La freccia in alto a sinistra ti riporta alla pagina precedente.',hint:'Per tornare direttamente alla home tocca il logo ALBA. Il menu in alto a destra apre le altre sezioni.'},
    {art:'frigo',title:'Tieni le app preferite a portata di mano',text:'Apri i tre puntini sulla scheda di un’app attiva. Scegli “Aggiungi ai preferiti”. Al posto dei puntini comparirà una stella.',hint:'Tocca la stella per rimuovere il preferito. In Riepilogo puoi personalizzare le sezioni della home.'},
    {art:'appunti',title:'Ricorda una scadenza',text:'In Appunti crea una nota, scegli data e ora della scadenza, imposta l’anticipo e salva.',hint:'Controlla la campanella nella home. In Notifiche, scegli “Attiva notifiche push” e autorizza il dispositivo se il browser lo consente.'},
    {art:'deck',title:'Invita gli amici a giocare',text:'Nella home apri Nomi Cose Città, scegli un soprannome e crea una partita. Condividi il link su WhatsApp o mostra il QR.',hint:'Chi riceve l’invito può entrare senza account. Per rivedere questo tutorial apri il menu della home e scegli Guida iniziale.'}
  ];
  next(){
    if(this.current()<this.steps.length-1){this.current.update(v=>v+1);return;}
    if(this.saving)return;
    this.saving=true;
    this.api.savePreferences({onboardingCompleted:true}).subscribe({
      next:()=>this.router.navigateByUrl('/'),
      error:()=>{this.saving=false;this.error=true;}
    });
  }
}
