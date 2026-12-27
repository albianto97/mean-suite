import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongPlayer, PingpongSet } from '../../../core/pingpong/pingpong.models';

@Component({ selector:'app-pingpong-double-match-new', standalone:true, imports:[CommonModule,FormsModule], templateUrl:'./pingpong-double-match-new.component.html', styleUrls:['./pingpong-double-match-new.component.css'] })
export class PingpongDoubleMatchNewComponent implements OnInit{
 private api=inject(PingpongApiService);
 players=signal<PingpongPlayer[]>([]);
 ids=['','','',''];bestOf:1|3|5=3;pointsToWin:11|21=11;
 sets:PingpongSet[]=[];message='';error='';busy=false;
 ngOnInit(){this.reset();this.api.listPlayers().subscribe({next:r=>this.players.set(r.players),error:()=>this.error='Impossibile caricare i giocatori.'})}
 reset(){this.sets=Array.from({length:this.bestOf},()=>({p1:0,p2:0}));this.error=this.message=''}
 balance(){
   const sorted=this.players().filter(p=>this.ids.includes(p._id)).sort((a,b)=>b.singleRating-a.singleRating);
   if(sorted.length===4)this.ids=[0,3,1,2].map(n=>sorted[n]._id);
 }
 submit(){
   if(this.busy)return;
   this.message=this.error='';
   if(this.ids.includes('')||new Set(this.ids).size!==4){this.error='Scegli quattro giocatori diversi.';return}
   const sets=this.sets.slice();
   while(sets.length&&!sets[sets.length-1].p1&&!sets[sets.length-1].p2)sets.pop();
   this.busy=true;
   this.api.createDoubleMatch({team1PlayerIds:this.ids.slice(0,2),team2PlayerIds:this.ids.slice(2),bestOf:this.bestOf,pointsToWin:this.pointsToWin,sets}).subscribe({
     next:r=>{this.busy=false;this.reset();this.message='Risultato salvato. Vince la coppia '+(r.match.winnerSide==='side1'?'A':'B')+'.'},
     error:e=>{this.busy=false;this.error=e.error?.message||'Verifica i punteggi.'}
   })
 }
}
