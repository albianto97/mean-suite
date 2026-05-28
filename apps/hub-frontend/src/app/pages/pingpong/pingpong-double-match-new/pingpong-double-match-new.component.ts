import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongPlayer, PingpongSet } from '../../../core/pingpong/pingpong.models';

@Component({ selector:'app-pingpong-double-match-new', standalone:true, imports:[CommonModule,FormsModule], templateUrl:'./pingpong-double-match-new.component.html', styleUrls:['./pingpong-double-match-new.component.css'] })
export class PingpongDoubleMatchNewComponent implements OnInit{
  private readonly api=inject(PingpongApiService); players=signal<PingpongPlayer[]>([]); team1=['','']; team2=['','']; bestOf:1|3|5=3; pointsToWin:11|21=11; sets:PingpongSet[]=[{p1:11,p2:9}]; message=''; error='';
  ngOnInit(){this.api.listPlayers().subscribe(r=>this.players.set(r.players));}
  addSet(){this.sets.push({p1:11,p2:9});} removeSet(i:number){this.sets.splice(i,1);}
  submit(){this.error='';this.message='';this.api.createDoubleMatch({team1PlayerIds:this.team1,team2PlayerIds:this.team2,bestOf:this.bestOf,pointsToWin:this.pointsToWin,sets:this.sets}).subscribe({next:()=>{this.message='Match doppio salvato';},error:e=>this.error=e?.error?.message||'Errore'});}
}
