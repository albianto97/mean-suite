import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { HubApiService } from '../../../core/hub/hub-api.service';

@Component({selector:'app-onboarding',standalone:true,imports:[CommonModule,RouterLink],templateUrl: './onboarding.component.html',styleUrls: ['./onboarding.component.css']})
export class OnboardingComponent implements OnInit{private api=inject(HubApiService);private router=inject(Router);current=signal(0);steps=[{title:'Scegli progetti',text:'Entra nei progetti disponibili o richiedi accesso.'},{title:'Imposta tema',text:'Usa tema chiaro/scuro e colori diversi per progetto.'},{title:'Attiva notifiche',text:'Controlla messaggi, scadenze, budget e attività.'},{title:'Personalizza home',text:'Preferiti, azioni rapide e widget.'}];ngOnInit(){this.api.preferences().subscribe(r=>{if(r.preferences?.onboardingCompleted)this.current.set(this.steps.length);});}next(){if(this.current()<this.steps.length){this.current.update(v=>v+1);return;}this.api.savePreferences({onboardingCompleted:true}).subscribe(()=>this.router.navigateByUrl('/'));}}
