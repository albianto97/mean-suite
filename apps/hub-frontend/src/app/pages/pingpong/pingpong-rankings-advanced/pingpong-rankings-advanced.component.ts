import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';

@Component({ selector:'app-pingpong-rankings-advanced', standalone:true, imports:[CommonModule], templateUrl:'./pingpong-rankings-advanced.component.html', styleUrls:['./pingpong-rankings-advanced.component.css'] })
export class PingpongRankingsAdvancedComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  pairs = signal<any[]>([]); bestDouble = signal<any[]>([]); total = signal<any[]>([]);
  ngOnInit(){ this.api.doublePairsRanking().subscribe(r=>this.pairs.set(r.ranking)); this.api.bestDoublePlayersRanking().subscribe(r=>this.bestDouble.set(r.ranking)); this.api.totalRanking().subscribe(r=>this.total.set(r.ranking)); }
  pairName(pair:any){ return pair?.players?.map((p:any)=>p.username).join(' / ') || '-'; }
}
