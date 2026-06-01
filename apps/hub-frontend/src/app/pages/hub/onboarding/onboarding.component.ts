import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { HubApiService } from '../../../core/hub/hub-api.service';

@Component({selector:'app-onboarding',standalone:true,imports:[CommonModule,RouterLink],template:`
<section class="onboarding card panel">
  <p class="badge">Primo avvio</p><h1>Configura ALBI</h1><p class="small">Scegli i preferiti e completa i passaggi essenziali. Potrai cambiare tutto dall’Hub.</p>
  <div class="steps"><article *ngFor="let s of steps; let i=index" [class.done]="i < current()"><strong>{{i+1}}. {{s.title}}</strong><p>{{s.text}}</p></article></div>
  <div class="actions"><button class="btn primary" (click)="next()">{{ current() >= steps.length ? 'Entra nell’Hub' : 'Avanti' }}</button><a class="btn" routerLink="/">Salta</a></div>
</section>`,styles:[`.onboarding{max-width:760px;margin:0 auto}.onboarding h1{font-size:clamp(2rem,6vw,3.4rem);margin:.2rem 0}.steps{display:grid;gap:.75rem;margin:1rem 0}.steps article{border:1px solid rgba(15,23,42,.1);border-radius:18px;padding:1rem;background:rgba(15,23,42,.035)}.steps article.done{border-color:rgba(34,197,94,.4);background:rgba(34,197,94,.09)}.steps p{color:var(--muted)}.actions{display:flex;gap:.6rem;flex-wrap:wrap}`]})
export class OnboardingComponent implements OnInit{private api=inject(HubApiService);private router=inject(Router);current=signal(0);steps=[{title:'Scegli progetti',text:'Entra nei progetti disponibili o richiedi accesso.'},{title:'Imposta tema',text:'Usa tema chiaro/scuro e colori diversi per progetto.'},{title:'Attiva notifiche',text:'Controlla messaggi, scadenze, budget e attività.'},{title:'Personalizza home',text:'Preferiti, azioni rapide e widget.'}];ngOnInit(){this.api.preferences().subscribe(r=>{if(r.preferences?.onboardingCompleted)this.current.set(this.steps.length);});}next(){if(this.current()<this.steps.length){this.current.update(v=>v+1);return;}this.api.savePreferences({onboardingCompleted:true}).subscribe(()=>this.router.navigateByUrl('/'));}}
