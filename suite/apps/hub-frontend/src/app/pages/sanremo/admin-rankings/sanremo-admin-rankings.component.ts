import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';

import {SanremoApiService} from '../../../core/sanremo/sanremo-api.service';
import {SanremoArtist} from '../../../core/sanremo/sanremo.models';
@Component({ standalone: true, imports: [CommonModule, FormsModule], templateUrl: './sanremo-admin-rankings.component.html', styleUrls: ['./sanremo-admin-rankings.component.css'] })
export class SanremoAdminRankingsComponent {
  private api = inject(SanremoAdvancedApiService);
  editionYear = 2027;
  message = '';
  downloading = false;

  cast:SanremoArtist[]=[];
  ids=['','','','',''];
  constructor(){inject(SanremoApiService).listArtists().subscribe(r=>this.cast=r.artists.filter(a=>a.active))}
  publish(){
    if(this.ids.some(id=>!id)||new Set(this.ids).size!==5){this.message='Scegli cinque artisti diversi.';return}
    if(!confirm('Pubblicare la top 5 e chiudere i pronostici avanzati? I punteggi saranno ricalcolati.'))return;
    const ranking=this.ids.map((artistId,i)=>({artistId,position:i+1,artistName:this.cast.find(a=>a._id===artistId)!.name,totalScore:0,averageScore:0,totalVotes:0}));
    this.api.snapshotRanking({editionYear:2027,type:'final',ranking}).subscribe({
      next:()=>this.message='Risultati pubblicati e punti aggiornati.',error:()=>this.message='Verifica la classifica e riprova.'
    })
  }
  downloadCsv(): void {
    this.downloading = true;
    this.api.exportRankingCsv(this.editionYear).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `sanremo-${this.editionYear}-ranking.csv`;
        anchor.click();
        URL.revokeObjectURL(url);
        this.downloading = false;
      },
      error: () => {
        this.message = 'Errore durante l’esportazione CSV.';
        this.downloading = false;
      },
    });
  }
}
