import {Component,inject,ViewEncapsulation} from '@angular/core';
import {SpeseLayoutComponent} from '../../layouts/spese-layout/spese-layout.component';
@Component({encapsulation:ViewEncapsulation.ShadowDom,standalone:true,styleUrl:'./ledger.css',template:`
<main class="ledger29"><header><small>Su questo dispositivo</small><h1>Impostazioni</h1></header>
<nav><a href="/spese/legenda">Categorie e legenda</a> · <a href="/spese/preferenze">Preferenze del progetto</a></nav><h2>Sezioni del menu</h2><section>
@for(item of layout.options;track item.route;let i=$index){
  <div class="cat"><button [disabled]="$first" [attr.aria-label]="'Sposta su '+item.label" (click)="layout.move(i,-1)">↑</button>
  <button [disabled]="$last" [attr.aria-label]="'Sposta giù '+item.label" (click)="layout.move(i,1)">↓</button>
  <b style="flex:1">{{item.label}}</b><input type="checkbox" role="switch" [attr.aria-label]="item.label" [checked]="item.enabled" (change)="item.enabled=!item.enabled;layout.save()"></div>
}</section></main>`,styles:[`.cat button{width:32px;height:36px;font-size:20px}.cat button:disabled{opacity:.25}.cat input{width:36px;height:22px;accent-color:var(--blue)}`]})
export class Preferences{layout=inject(SpeseLayoutComponent)}
