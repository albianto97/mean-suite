import {Component,inject,OnDestroy,ViewEncapsulation} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {environment} from '../../../environments/environment';
import {replay, Sheet} from './engine';

@Component({standalone:true,encapsulation:ViewEncapsulation.ShadowDom,styleUrl:'./score.css',
 template:`<main>@if(game){
 <small>ALBA · IN DIRETTA · SOLA LETTURA</small><h1>{{game.rules.title}}</h1>
 <h2>Mani giocate · {{game.hands.length}}</h2>
 <div class="boards">@for(n of game.names;track $index;let i=$index){
 <article [class.won]="state.winners.includes(i)"><b>{{n}}</b><strong>{{state.scores[i]}}</strong>
 @if(state.winners.includes(i)){🏆 Vittoria}</article>}</div>
 }<p>{{message}}</p></main>`})
export class PublicBoard implements OnDestroy{
 game?:Sheet;state!:ReturnType<typeof replay>;message='Caricamento…';
 token=inject(ActivatedRoute).snapshot.paramMap.get('token');
 timer?:number;closed=false;
 constructor(){void this.load()}
 async load(){
   try{
     const response=await fetch(environment.apiBaseUrl+'/api/tabellone/'+encodeURIComponent(this.token||''),{credentials:'omit'});
     if(response.status===404){this.game=undefined;this.message='Link scaduto o revocato.';return}
     if(!response.ok)throw Error();
     this.game=await response.json();this.state=replay(this.game!);this.message='';
   }catch{this.message='In attesa di connessione…'}
   if(!this.closed)this.timer=window.setTimeout(()=>this.load(),5000);
 }
 ngOnDestroy(){this.closed=true;clearTimeout(this.timer)}
}
