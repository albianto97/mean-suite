import {Component,ViewEncapsulation,inject,signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {environment} from '../../../environments/environment';

interface Card {key:string;name:string;value:number;label:string}
interface Overview {cards:Card[];order:string[];weekly:boolean;ready:boolean}
@Component({selector:'albi-pulse',standalone:true,imports:[RouterLink,FormsModule],
encapsulation:ViewEncapsulation.ShadowDom,styleUrl:'./overview.css',template:`
<section>
<header><h2>La mia settimana</h2>
@if(data()){<button [disabled]="busy()" (click)="customize()">{{edit?'Annulla':'Personalizza'}}</button>}
</header>
@if(data();as d){
@if(edit){
<fieldset class="edit" [disabled]="busy()">
<p>Scegli le schede e usa le frecce per ordinarle. Selezionate · {{order.length}} su {{d.cards.length}}</p>
<div class="tools"><button (click)="order=list()">Seleziona tutte</button><button (click)="order=[]">Deseleziona tutte</button></div>
@for(key of list();track key;let i=$index){
<div class="row"><label><input type="checkbox" [checked]="order.includes(key)" (change)="toggle(key)"> {{card(key).name}}</label>
@if(order.includes(key)){
<button [disabled]="!i" (click)="move(i,-1)" [attr.aria-label]="'Sposta su '+card(key).name">↑</button>
<button [disabled]="i===order.length-1" (click)="move(i,1)" [attr.aria-label]="'Sposta giù '+card(key).name">↓</button>
}</div>}
@if(d.ready){
<label><input type="checkbox" [(ngModel)]="weekly"> Riepilogo via email ogni lunedì alle 8, ora italiana</label>
<p>{{weekly&&!order.length?'Seleziona almeno una scheda o disattiva l’email.':'L’email contiene solo i conteggi delle schede selezionate.'}}</p>
}@else{<p>Riepilogo via email non disponibile.</p>}
<button class="save" [disabled]="weekly&&!order.length" (click)="save()">Salva preferenze</button>
</fieldset>
}@else if(d.order.length){
<p>{{active()}} schede con attività su {{d.order.length}} · {{stamp()}}</p>
<div class="tools">
@for(label of periods;track label;let i=$index){
<button [attr.aria-pressed]="period===i" (click)="period=i;expanded=false">{{label}}</button>
}
</div>
<label><input type="checkbox" [(ngModel)]="hideZero" (change)="expanded=false"> Nascondi le schede a zero</label>
<div class="tiles">
@for(c of shown().slice(0,expanded?d.order.length:6);track c.key){
<a [routerLink]="'/'+c.key"><strong>{{c.name}} ↗</strong><b>{{c.value}}</b><small>{{c.label}}</small></a>
}@empty{<p>Nessuna scheda con questi filtri.</p>}
</div>
<footer>
@if(shown().length>6){<button (click)="expanded=!expanded">{{expanded?'Mostra meno':'Mostra tutte ('+shown().length+')'}}</button>}
@if(!shown().length){<button (click)="period=0;hideZero=false">Mostra tutte le schede</button>}
<button [disabled]="busy()" (click)="refresh()">Aggiorna</button>
</footer>
}@else{<p>Premi Personalizza per scegliere le app da seguire.</p>}
}@else if(!busy()){<button (click)="refresh()">Riprova</button>}
<p role="status">{{busy()?(edit?'Salvataggio…':'Aggiornamento…'):msg()}}</p>
</section>`})
export class Pulse {
 private http=inject(HttpClient);url=environment.apiBaseUrl+'/api/pulse';
 data=signal<Overview|null>(null);order:string[]=[];weekly=false;edit=false;msg=signal('');busy=signal(false);
 periods=['Tutte','Prossimi 7 giorni','Ultimi 7 giorni','Altri dati'];
 period=0;expanded=false;hideZero=false;stamp=signal('');
 constructor(){this.refresh()}
 refresh(){
   this.busy.set(true);this.msg.set('');
   this.http.get<Overview>(this.url).subscribe({next:d=>this.load(d),error:()=>{this.msg.set('Aggiornamento non riuscito. Riprova.');this.busy.set(false)}})
 }
 load(d:Overview){
   this.data.set(d);this.order=[...d.order];this.weekly=d.weekly;
   this.stamp.set('Aggiornato alle '+new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}));this.busy.set(false)
 }
 customize(){
   this.order=[...this.data()!.order];this.weekly=this.data()!.weekly;this.edit=!this.edit;this.msg.set('')
 }
 card(k:string){return this.data()!.cards.find(c=>c.key===k)!}
 category(k:string){return ['regali','valigia','appunti','frigo'].includes(k)?1:['spese','pingpong'].includes(k)?2:3}
 active(){return this.data()!.order.filter(k=>this.card(k).value>0).length}
 shown(){return this.data()!.order.map(k=>this.card(k)).filter(c=>(!this.period||this.category(c.key)===this.period)&&(!this.hideZero||c.value>0))}
 list(){return [...this.order,...this.data()!.cards.map(c=>c.key).filter(k=>!this.order.includes(k))]}
 toggle(k:string){this.order=this.order.includes(k)?this.order.filter(x=>x!==k):[...this.order,k]}
 move(i:number,n:number){[this.order[i],this.order[i+n]]=[this.order[i+n],this.order[i]]}
 save(){
   this.busy.set(true);
   this.http.put<Overview>(this.url,{order:this.order,weekly:this.weekly}).subscribe({
     next:d=>{this.edit=false;this.period=0;this.hideZero=this.expanded=false;this.msg.set('Preferenze salvate');this.load(d)},
     error:()=>{this.msg.set('Salvataggio non riuscito. Riprova.');this.busy.set(false)}
   })
 }
}
