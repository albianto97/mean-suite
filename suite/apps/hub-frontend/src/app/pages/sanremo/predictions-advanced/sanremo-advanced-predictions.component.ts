import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { SanremoArtist } from '../../../core/sanremo/sanremo.models';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';
import { SanremoPrediction } from '../../../core/sanremo/sanremo-advanced.models';

@Component({ standalone: true, imports: [CommonModule, FormsModule], templateUrl: './sanremo-advanced-predictions.component.html', styleUrls: ['./sanremo-advanced-predictions.component.css'] })
export class SanremoAdvancedPredictionsComponent implements OnInit {
  private api = inject(SanremoAdvancedApiService);
  editionYear = 2027;
  prediction: SanremoPrediction = { editionYear: this.editionYear, top5: [] };
  saved = false;
  artists: SanremoArtist[] = [];
  private catalog = inject(SanremoApiService);
  ngOnInit() {
    this.catalog.listArtists().subscribe(r => this.artists = r.artists.filter(a => a.active));
    this.load();
  }
  load() { this.saved=false; this.prediction={editionYear:this.editionYear,top5:[]}; this.api.myPrediction(this.editionYear).subscribe(r => { if (r.prediction) this.prediction = r.prediction; }); }
  updateTop5(value: string): void {
    this.prediction.top5 = String(value)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  feedback='';
  readonly valid = Boolean;
  save() {
    if (this.editionYear===2027) this.prediction.winnerArtistId=this.prediction.top5[0];
    this.prediction.editionYear = this.editionYear;
    this.api.savePrediction(this.prediction).subscribe({next:r => {
      this.prediction = r.prediction;
      this.saved = true;this.feedback='';
    },error:e=>this.feedback=e.error?.message||'Controlla la selezione.'});
  }
}

