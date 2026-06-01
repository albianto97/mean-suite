import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongMatch, PingpongPlayer } from '../../../core/pingpong/pingpong.models';

@Component({
  selector:'app-pingpong-stats',
  standalone:true,
  imports:[CommonModule, FormsModule, DecimalPipe, DatePipe],
  template:`
  <section class="stats-page">
    <header class="hero"><div><p class="eyebrow">Ping Pong Stats</p><h1>Dashboard prestazioni</h1><p>Statistiche aggregate, andamento ELO, migliori giocatori e storico partite senza JSON grezzo.</p></div><button class="primary" (click)="load()">Aggiorna</button></header>

    <div class="toolbar">
      <label>Giocatore<select [(ngModel)]="selectedPlayerId"><option value="">Tutti</option><option *ngFor="let p of players()" [value]="p._id">{{p.username}}</option></select></label>
      <label>Tipo<select [(ngModel)]="typeFilter"><option value="all">Tutti</option><option value="single">Singolo</option><option value="double">Doppio</option></select></label>
    </div>

    <div class="stats-grid">
      <article><span>{{filteredMatches().length}}</span><small>partite</small></article>
      <article><span>{{winRate() | number:'1.0-0'}}%</span><small>win rate</small></article>
      <article><span>{{setsBalance()}}</span><small>saldo set</small></article>
      <article><span>{{pointsBalance()}}</span><small>saldo punti</small></article>
    </div>

    <div class="grid two">
      <article class="panel"><h2>Classifica giocatori</h2><ul class="rank-list"><li *ngFor="let p of topPlayers(); let i=index"><span class="pos">{{i+1}}</span><div><strong>{{p.username}}</strong><small>{{p.singleRating || 1000}} ELO · {{p.stats?.wins || 0}}V/{{p.stats?.losses || 0}}S</small></div><b>{{playerWinRate(p)}}%</b></li></ul></article>
      <article class="panel"><h2>Trend recente</h2><div class="trend" *ngIf="recentMatches().length; else noMatches"><div *ngFor="let m of recentMatches()" class="bar" [style.height.%]="barHeight(m)"><span>{{matchDelta(m)}}</span></div></div><ng-template #noMatches><div class="empty">Nessuna partita registrata.</div></ng-template><p class="muted">Le barre sintetizzano il delta ELO delle ultime partite: sopra zero crescita, sotto zero calo.</p></article>
    </div>

    <article class="panel"><h2>Ultime partite</h2><div class="match-list"><article *ngFor="let m of recentMatches()" class="match"><div><strong>{{matchTitle(m)}}</strong><small>{{m.createdAt | date:'dd/MM/yyyy HH:mm'}} · {{m.type}}</small></div><span class="pill">{{setsText(m)}}</span></article></div></article>
  </section>`,
  styles:[`
    .stats-page{display:grid;gap:1.25rem;padding:1rem;max-width:1180px;margin:0 auto;color:var(--text,#102033)}.hero{display:flex;justify-content:space-between;gap:1rem;padding:1.25rem;border-radius:24px;background:linear-gradient(135deg,rgba(59,130,246,.16),rgba(14,165,233,.10));border:1px solid rgba(15,23,42,.08)}.hero h1{margin:.15rem 0;font-size:clamp(1.8rem,4vw,3rem)}.hero p,.muted{color:var(--muted,#64748b)}.eyebrow{font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#1d4ed8}.primary{border:0;border-radius:999px;background:#2563eb;color:#fff;font-weight:900;padding:.8rem 1rem;cursor:pointer}.toolbar{display:flex;gap:.75rem;flex-wrap:wrap}.toolbar label{display:grid;gap:.35rem;font-weight:800}.toolbar select{border:1px solid rgba(15,23,42,.16);border-radius:14px;padding:.7rem;background:#fff;color:#102033}.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.75rem}.stats-grid article,.panel{background:var(--surface,#fff);border:1px solid rgba(15,23,42,.08);border-radius:22px;box-shadow:0 12px 32px rgba(15,23,42,.07)}.stats-grid article{padding:1rem}.stats-grid span{display:block;font-size:2rem;font-weight:900}.stats-grid small{color:var(--muted,#64748b)}.grid.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.panel{padding:1.1rem}.panel h2{margin:0 0 .75rem}.rank-list{display:grid;gap:.6rem;list-style:none;padding:0;margin:0}.rank-list li{display:flex;align-items:center;gap:.75rem;padding:.75rem;border-radius:16px;background:rgba(148,163,184,.10)}.pos{display:grid;place-items:center;width:34px;height:34px;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-weight:900}.rank-list small{display:block;color:var(--muted,#64748b)}.rank-list b{margin-left:auto}.trend{height:220px;display:flex;align-items:flex-end;gap:.45rem;padding:1rem;border-radius:18px;background:rgba(15,23,42,.04)}.bar{flex:1;min-height:8%;border-radius:10px 10px 0 0;background:linear-gradient(180deg,#60a5fa,#2563eb);position:relative}.bar span{position:absolute;top:-1.35rem;font-size:.75rem;font-weight:800}.match-list{display:grid;gap:.6rem}.match{display:flex;justify-content:space-between;gap:.75rem;padding:.8rem;border-radius:16px;background:rgba(15,23,42,.04)}.match strong,.match small{display:block}.match small{color:var(--muted,#64748b)}.pill{white-space:nowrap;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-weight:900;padding:.35rem .55rem}.empty{padding:1rem;border-radius:16px;background:rgba(148,163,184,.10);color:var(--muted,#64748b)}@media(max-width:900px){.hero,.match{display:block}.hero button{margin-top:1rem}.stats-grid{grid-template-columns:repeat(2,1fr)}.grid.two{grid-template-columns:1fr}.stats-page{padding:.75rem}.toolbar{display:grid}.trend{overflow-x:auto}}
  `]
})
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
