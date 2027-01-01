import {Component,ViewEncapsulation,computed,input,output,signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {DatePipe,TitleCasePipe} from '@angular/common';
import {SmartDashboardItem} from '../../core/dashboard/smart-dashboard.service';
@Component({selector:'albi-app-alerts',standalone:true,imports:[RouterLink,DatePipe,TitleCasePipe],
encapsulation:ViewEncapsulation.ShadowDom,styleUrl:'./overview.css',template:`
<section>
<header><h2>Avvisi dalle app</h2><button [disabled]="loading()" (click)="refresh.emit()">{{loading()?'Aggiorno…':'Aggiorna'}}</button></header>
@if(error()){<p role="alert">Aggiornamento non riuscito. Riprova.</p>}
@if(items().length){
<p>{{items().length}} avvisi · {{important()}} da controllare</p>
<div class="tools">
<button [attr.aria-pressed]="!priority()" (click)="setPriority(false)">Tutti</button>
<button [attr.aria-pressed]="priority()" (click)="setPriority(true)">Da controllare</button>
<select aria-label="Filtra gli avvisi per app" [value]="app()" (change)="app.set($any($event.target).value);expanded=false">
<option value="">Tutte le app</option>
@for(k of sources();track k){<option [value]="k">{{k|titlecase}}</option>}
</select></div>
<div class="cards">
@for(n of visible().slice(0,expanded?visible().length:4);track $index){
<a [routerLink]="n.route||'/notifiche'" [attr.data-level]="n.severity">
<div class="row"><strong>{{n.projectKey|titlecase}} ↗</strong><small>{{n.severity==='danger'?'Urgente':n.severity==='warning'?'Attenzione':'Info'}}</small></div>
<b>{{n.title}}</b>{{n.message}}
@if(n.date){<small>{{n.date|date:'dd/MM/yyyy'}}</small>}
</a>
}@empty{<p>Nessun avviso con questi filtri.</p>}
</div>
<footer>
@if(visible().length>4){<button (click)="expanded=!expanded">{{expanded?'Mostra meno':'Mostra tutti ('+visible().length+')'}}</button>}
@if(priority()||app()){<button (click)="app.set('');setPriority(false)">Azzera filtri</button>}
</footer>
}@else if(!loading()&&!error()){<p>Nessun avviso dalle app al momento.</p>}
<a class="link" routerLink="/notifiche">Centro notifiche →</a>
</section>`})
export class AppAlerts {
 items=input.required<SmartDashboardItem[]>();loading=input(false);error=input(false);refresh=output<void>();
 priority=signal(false);app=signal('');expanded=false;
 rank(n:SmartDashboardItem){return n.severity==='danger'?0:n.severity==='warning'?1:2}
 important=computed(()=>this.items().filter(n=>this.rank(n)<2).length);
 sources=computed(()=>[...new Set([...this.items().map(n=>n.projectKey),this.app()].filter(Boolean))].sort());
 visible=computed(()=>this.items().filter(n=>(!this.app()||this.app()===n.projectKey)&&(!this.priority()||this.rank(n)<2))
   .sort((a,b)=>this.rank(a)-this.rank(b)||(Date.parse(a.date||'')||Infinity)-(Date.parse(b.date||'')||Infinity)));
 setPriority(value:boolean){this.priority.set(value);this.expanded=false}
}
