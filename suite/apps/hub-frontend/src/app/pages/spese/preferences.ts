import {Component,inject,ViewEncapsulation} from '@angular/core';
import {SpeseLayoutComponent} from '../../layouts/spese-layout/spese-layout.component';
@Component({encapsulation:ViewEncapsulation.ShadowDom,standalone:true,styleUrl:'./ledger.css',template:`
<main class="ledger29"><header><small>Su questo dispositivo</small><h1>Impostazioni</h1></header>
<h2>Aspetto</h2><nav>@for(m of modes;track m[0]){<button [attr.aria-pressed]="layout.mode===m[0]" (click)="layout.mode=m[0];layout.save()">{{m[1]}}</button>}</nav>
<h2>Sezioni del menu</h2><section>
@for(item of layout.options;track item.route;let i=$index){
  <div class="cat"><button [disabled]="$first" [attr.aria-label]="'Sposta su '+item.label" (click)="layout.move(i,-1)">↑</button>
  <button [disabled]="$last" [attr.aria-label]="'Sposta giù '+item.label" (click)="layout.move(i,1)">↓</button>
  <b style="flex:1">{{item.label}}</b><input type="checkbox" role="switch" [attr.aria-label]="item.label" [checked]="item.enabled" (change)="item.enabled=!item.enabled;layout.save()"></div>
}</section></main>`,styles:[`.cat button{width:32px;height:36px;font-size:20px}.cat button:disabled{opacity:.25}.cat input{width:36px;height:22px;accent-color:var(--blue)}`]})
export class Preferences{layout=inject(SpeseLayoutComponent);modes=[['light','Chiaro'],['dark','Scuro'],['auto','Automatico']]}
