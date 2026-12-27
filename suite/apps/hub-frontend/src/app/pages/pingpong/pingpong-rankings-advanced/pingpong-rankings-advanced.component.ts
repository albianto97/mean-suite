import {FormsModule} from '@angular/forms';
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';

@Component({ selector:'app-pingpong-rankings-advanced', standalone:true, imports:[CommonModule,FormsModule], templateUrl:'./pingpong-rankings-advanced.component.html', styleUrls:['./pingpong-rankings-advanced.component.css'] })
export class PingpongRankingsAdvancedComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
 tabs=['Coppie','Doppisti','Singolo','Generale'];tab=0;q='';error='';
 descriptions=['Elo della coppia · vittorie e partite giocate','Media di metà Elo delle coppie attive','Elo individuale · vittorie e partite giocate','Elo singolo più punteggio da doppista'];
 boards=signal<any[][]>([[],[],[],[]]);
 ngOnInit(){
  [this.api.doublePairsRanking(),this.api.bestDoublePlayersRanking(),this.api.ranking(),this.api.totalRanking()].forEach((obs,i)=>{
    obs.subscribe({next:(r:any)=>this.boards.update(b=>b.map((rows,j)=>i!==j?rows:r.ranking.map((x:any)=>{
      const p=x.pair||x.player;
      return {position:x.position,name:x.pair?p.players.map((a:any)=>a.username).join(' + '):p.username,
      score:[p.doubleRating,x.doubleScore,p.singleRating,x.totalScore][i],
      detail:i===1?x.pairsCount+' coppie':i===3?x.singleRating+' + '+x.doubleScore:p.stats.wins+' V / '+p.stats.matchesPlayed+' partite'}
    }))),error:()=>this.error='Errore di caricamento. Riprova.'});
  })
 }
 get rows(){return this.boards()[this.tab].filter(x=>x.name.toLowerCase().includes(this.q.trim().toLowerCase()))}
}
