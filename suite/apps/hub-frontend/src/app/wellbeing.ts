import {Component,inject,signal,ViewEncapsulation} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {FormsModule} from '@angular/forms';
import {environment} from '../environments/environment';
import {PROJECTS} from './core/projects/project.config';
import {UserStore} from './core/auth/user-store.service';
type Preferences={mutedApps:string[];start:number;end:number;quiet:boolean;evening:boolean;birthGroups:string[]};
@Component({selector:'albi-preferences',standalone:true,imports:[FormsModule],encapsulation:ViewEncapsulation.ShadowDom,
template:`<details><summary>Avvisi per app, orari e compleanni</summary>
@if(data();as d){
<fieldset [disabled]="saving()">
<label><input type="checkbox" [(ngModel)]="d.preferences.quiet"> Silenzia gli avvisi ALBI</label>
@if(d.preferences.quiet){
<div><label>Dalle <select [(ngModel)]="d.preferences.start">@for(h of hours;track h){<option [ngValue]="h">{{h}}:00</option>}</select></label>
<label>Alle <select [(ngModel)]="d.preferences.end">@for(h of hours;track h){<option [ngValue]="h">{{h}}:00</option>}</select></label></div>
<p>Ora italiana. Le notifiche restano nel centro avvisi. Le fasce possono superare la mezzanotte.</p>
}
<label><input type="checkbox" [(ngModel)]="d.preferences.evening"> Riepilogo serale alle 20, ora italiana</label>
<p>Solo se ci sono impegni per domani nel calendario ALBI.</p>
<details><summary>App da silenziare · {{d.preferences.mutedApps.length}}</summary>
<p>Seleziona le app da tenere in silenzio. Gli avvisi restano consultabili nel centro notifiche.</p>
@for(app of apps;track app.key){
<label><input type="checkbox" [checked]="d.preferences.mutedApps.includes(app.key)" (change)="mute(d.preferences,app.key)"> {{app.label}}</label>
}</details>
@if(d.groups.length){
<b>Compleanno nei calendari condivisi</b>
<p>Scegli i gruppi che possono vedere giorno, mese e soprannome o nome, anche per i nuovi membri. Inserisci prima la data nel profilo.</p>
@for(g of d.groups;track g._id){
<label><input type="checkbox" [checked]="d.preferences.birthGroups.includes(g._id)" (change)="toggle(d.preferences,g._id)"> {{g.name}}</label>
}}
<button (click)="save(d.preferences)">Salva preferenze</button>
</fieldset>
}@else{<button (click)="load()">Ricarica preferenze</button>}
<p role="status">{{message()}}</p></details>`,
styles:[`:host{display:block;color:var(--suite-text);margin:14px 0}details{border-radius:18px;background:var(--suite-surface);padding:16px}summary{cursor:pointer;font-weight:700}fieldset{border:0;padding:0;min-width:0}div,label{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0}input{width:20px;height:20px}button,select{background:var(--suite-inset);color:inherit;border:0;border-radius:12px;font:inherit;padding:12px}button{background:var(--suite-text);color:var(--suite-surface);cursor:pointer}p{color:var(--suite-soft);line-height:1.45}`]})
export class Wellbeing{
 http=inject(HttpClient);base=environment.apiBaseUrl+'/api/wellbeing';
 hours=Array.from({length:24},(_,i)=>i);
 data=signal<{preferences:Preferences;groups:{name:string;_id:string}[]}|null>(null);
 message=signal('');saving=signal(false);
 private user=inject(UserStore).get();
 apps=PROJECTS.filter(a=>this.user?.role==='admin'||this.user?.allowedProjects?.includes(a.key));
 mute(p:Preferences,k:string){p.mutedApps=p.mutedApps.includes(k)?p.mutedApps.filter(v=>v!==k):[...p.mutedApps,k]}
 constructor(){this.load()}
 load(){this.http.get<any>(this.base).subscribe({next:r=>{if(r.preferences?.birthGroups){r.preferences.mutedApps??=[];this.data.set(r)}this.message.set('')},error:()=>this.message.set('Preferenze non disponibili.')})}
 toggle(p:Preferences,k:string){p.birthGroups=p.birthGroups.includes(k)?p.birthGroups.filter(v=>v!==k):[...p.birthGroups,k]}
 save(p:Preferences){
   if(p.quiet&&p.start===p.end){this.message.set('Seleziona due ore diverse.');return}
   this.saving.set(true);
   this.http.put(this.base,p).subscribe({next:()=>{this.message.set('Preferenze salvate.');this.saving.set(false)},error:()=>{this.message.set('Verifica i gruppi e riprova.');this.saving.set(false)}})
 }
}
