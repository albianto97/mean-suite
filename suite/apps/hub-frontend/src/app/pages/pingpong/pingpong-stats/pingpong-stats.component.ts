import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongMatch, PingpongPlayer } from '../../../core/pingpong/pingpong.models';

@Component({
  selector:'app-pingpong-stats',
  standalone:true,
  imports:[CommonModule, FormsModule, DecimalPipe, DatePipe],
  templateUrl: './pingpong-stats.component.html',
  styleUrls: ['./pingpong-stats.component.css']})
export class PingpongStatsComponent implements OnInit{
  private api=inject(PingpongApiService);
  players=signal<PingpongPlayer[]>([]); matches=signal<PingpongMatch[]>([]);
  selectedPlayerId=''; typeFilter:'all'|'single'|'double'='all';
  ngOnInit(){this.load();}
  load(){this.api.listPlayers().subscribe(r=>this.players.set(r.players||[])); this.api.listMatches().subscribe(r=>this.matches.set(r.matches||[]));}
  filteredMatches=computed(()=>this.matches().filter(m=>(this.typeFilter==='all'||m.type===this.typeFilter)&&(!this.selectedPlayerId||this.matchHasPlayer(m,this.selectedPlayerId))));
  recentMatches=computed(()=>this.filteredMatches().slice(0,12));
  topPlayers=computed(()=>[...this.players()].sort((a,b)=>(b.singleRating||0)-(a.singleRating||0)).slice(0,8));
  winRate=computed(()=>{const id=this.selectedPlayerId; if(!id) return this.averageWinRate(); const ms=this.filteredMatches(); if(!ms.length) return 0; const wins=ms.filter(m=>this.playerWon(m,id)).length; return wins/ms.length*100;});
  setsBalance=computed(()=>this.filteredMatches().reduce((s,m)=>s+this.setDiff(m),0));
  pointsBalance=computed(()=>this.filteredMatches().reduce((s,m)=>s+this.pointDiff(m),0));
  private averageWinRate(){const ps=this.players(); if(!ps.length)return 0; return ps.reduce((sum,p)=>sum+this.playerWinRate(p),0)/ps.length;}
  playerWinRate(p:PingpongPlayer){const w=p.stats?.wins||0,l=p.stats?.losses||0,t=w+l; return t?Math.round(w/t*100):0;}
  matchHasPlayer(m:PingpongMatch,id:string){return [m.player1?._id,m.player2?._id,...(m.team1Players||[]).map(p=>p._id),...(m.team2Players||[]).map(p=>p._id)].includes(id);}
  playerWon(m:PingpongMatch,id:string){return m.winner?._id===id || (m.winningPair?.players||[]).some(p=>p._id===id);}
  setDiff(m:PingpongMatch){let a=0,b=0;(m.sets||[]).forEach(s=>s.p1>s.p2?a++:b++); return this.selectedPlayerId && !this.sideOneHas(m,this.selectedPlayerId) ? b-a : a-b;}
  pointDiff(m:PingpongMatch){const a=(m.sets||[]).reduce((s,x)=>s+x.p1,0), b=(m.sets||[]).reduce((s,x)=>s+x.p2,0); return this.selectedPlayerId && !this.sideOneHas(m,this.selectedPlayerId) ? b-a : a-b;}
  sideOneHas(m:PingpongMatch,id:string){return m.player1?._id===id || (m.team1Players||[]).some(p=>p._id===id);}
  matchTitle(m:PingpongMatch){if(m.type==='single') return `${m.player1?.username||'P1'} vs ${m.player2?.username||'P2'}`; return `${(m.team1Players||[]).map(p=>p.username).join(' / ')} vs ${(m.team2Players||[]).map(p=>p.username).join(' / ')}`;}
  setsText(m:PingpongMatch){let a=0,b=0;(m.sets||[]).forEach(s=>s.p1>s.p2?a++:b++); return `${a}-${b}`;}
  matchDelta(m:PingpongMatch){return m.ratingDelta?.side1 ?? 0;}
  barHeight(m:PingpongMatch){return Math.max(8, Math.min(100, 45 + Math.abs(this.matchDelta(m))*3));}
}
