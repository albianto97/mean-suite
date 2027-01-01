import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { SanremoCategory, SanremoNight } from '../../../core/sanremo/sanremo.models';

@Component({
  selector: 'app-sanremo-night',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sanremo-night.component.html',
  styleUrls: ['./sanremo-night.component.css'],
})
export class SanremoNightComponent implements OnInit {
  private readonly api = inject(SanremoApiService);
  private readonly route = inject(ActivatedRoute);

  night?: SanremoNight;
  values: Record<string, number> = {};
  number = 1;
  savingKey = '';
  errorMessage = '';

  artistKey=(_:number,a:{_id:string})=>a._id;
  focusArtist(id:string){document.getElementById(id)?.scrollIntoView({block:'center',behavior:'smooth'})}
  live:any;
  average(id:string){return this.live.ranking.find((r:any)=>r.artist._id===id)?.avgVote}
  timer?:ReturnType<typeof setInterval>;
  ngOnDestroy(){clearInterval(this.timer)}
  refresh(){
    const n=this.number;
    this.api.getNight(n).subscribe({next:r=>{
      if(this.number!==n)return;
      this.night=r.night;
      if(r.night.rankingsVisible)this.api.ranking(n).subscribe(v=>{if(this.number===n)this.live=v});
      else this.live=null;
    },error:()=>this.errorMessage='Aggiornamento non disponibile'});
  }
  ngOnInit(): void {
    this.timer=setInterval(()=>{if(!document.hidden)this.refresh()},20000);
    this.route.paramMap.subscribe((params) => {
      this.live=null; this.number = Number(params.get('number') || 1);
      this.load();
      this.refresh();
    });
  }

  load(): void {
    this.errorMessage = '';

    this.values={};this.night=undefined;

    this.api.myVotes(this.number).subscribe({
      next: (r) => {
        for (const vote of r.votes) {
          const artistId = typeof vote.artistId === 'string' ? vote.artistId : vote.artistId._id;
          this.values[`${artistId}:${vote.category}`] = vote.value;
        }
      },
    });
  }

  label(category: SanremoCategory): string {
    return category === 'song' ? 'Canzone' : category === 'look' ? 'Look' : 'Performance';
  }

  save(artistId: string, category: SanremoCategory): void {
    const value = Number(this.values[`${artistId}:${category}`]);
    if (value < 1 || value > 10) return;

    this.savingKey = `${artistId}:${category}`;
    this.api.saveVote(this.number, { artistId, category, value }).subscribe({
      next: () => {this.savingKey = '';this.refresh()},
      error: (err) => {
        this.savingKey = '';
        this.errorMessage = err?.error?.message || 'Errore salvataggio voto.';
      },
    });
  }
}
