import {Component,inject,signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {CommonModule} from '@angular/common';
import {RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {environment} from '../../../environments/environment';
@Component({selector:'albi-pulse',standalone:true,imports:[CommonModule,RouterLink,FormsModule],template:`
<section *ngIf="data() as d" class="pulse">
 <div class="top"><b>La mia settimana</b><button (click)="edit=!edit">{{edit?'Chiudi':'Personalizza schede'}}</button></div>
 <div *ngIf="edit" class="edit">
  <p>Scegli le app e usa le frecce per ordinarle.</p>
  <div class="row" *ngFor="let key of list();let i=index">
   <label><input type="checkbox" [checked]="order.includes(key)" (change)="toggle(key)"> {{card(key).name}}</label>
   <button [disabled]="!i||i>=order.length" (click)="move(i,-1)" [attr.aria-label]="'Sposta su '+card(key).name">↑</button>
   <button [disabled]="i>=order.length-1" (click)="move(i,1)" [attr.aria-label]="'Sposta giù '+card(key).name">↓</button>
  </div>
  <label *ngIf="d.ready"><input type="checkbox" [(ngModel)]="weekly"> Riepilogo via email ogni lunedì alle 8, ora italiana</label>
  <p>{{d.ready?'Solo i conteggi delle schede visibili.':'Riepilogo via email · a breve disponibile'}}</p>
  <button class="save" [disabled]="busy" (click)="save()">Salva preferenze</button>
 </div>
 <p role="status" *ngIf="msg">{{msg}}</p>
 <div class="tiles"><a *ngFor="let k of d.order" [routerLink]="'/'+k">
  <strong>{{card(k).name}} →</strong><b>{{card(k).value}}</b><span>{{card(k).label}}</span>
 </a></div>
</section>`,styles:[`
.pulse{margin:18px 0 24px;color:var(--text);font-size:14px}.top,.row{display:flex;align-items:center;gap:6px;justify-content:space-between}.top>b{font-size:18px}.row label{flex:1}
button,.tiles a{background:var(--card,rgba(136,148,220,.1));color:inherit;border:1px solid var(--border,#9494b944);border-radius:14px;padding:10px;font-weight:600;min-height:44px;min-width:42px}
.tiles{display:flex;gap:10px;overflow:auto;scroll-snap-type:x mandatory;padding:10px 0}
.tiles a{flex:1 0 142px;display:grid;gap:4px;text-decoration:none;scroll-snap-align:start;border-top:3px solid #8276ed;font-weight:400}.tiles a:nth-child(3n+2){border-top-color:#1bae91}.tiles a:nth-child(3n){border-top-color:#e9a43e}.tiles b{font-size:28px;line-height:1.2}.tiles span{font-size:13px}
.edit{max-width:560px;margin:12px auto}.row{margin-bottom:6px}label{display:flex;align-items:center;gap:9px;padding:9px 0}input{width:20px;height:20px;accent-color:#624bdb}.save{background:#5846cc;color:white}button:disabled{opacity:.35}
`]})
export class Pulse {
 private http=inject(HttpClient);url=environment.apiBaseUrl+'/api/pulse';
 data=signal<any>(null);order:string[]=[];weekly=false;edit=false;msg='';busy=false;
 constructor(){this.http.get(this.url).subscribe(d=>this.load(d))}
 load(d:any){this.order=[...d.order];this.weekly=d.weekly;this.data.set(d)}
 card(k:string){return this.data().cards.find((c:any)=>c.key===k)}
 list(){return [...this.order,...this.data().cards.map((c:any)=>c.key).filter((k:string)=>!this.order.includes(k))]}
 toggle(k:string){this.order=this.order.includes(k)?this.order.filter(x=>x!==k):[...this.order,k]}
 move(i:number,n:number){[this.order[i],this.order[i+n]]=[this.order[i+n],this.order[i]]}
 save(){this.busy=true;this.http.put(this.url,{order:this.order,weekly:this.weekly}).subscribe({next:d=>{this.busy=this.edit=false;this.msg='Preferenze salvate';this.load(d)},error:e=>{this.msg=e.userMessage;this.busy=false;this.data.update(d=>({...d}))}})}
}
