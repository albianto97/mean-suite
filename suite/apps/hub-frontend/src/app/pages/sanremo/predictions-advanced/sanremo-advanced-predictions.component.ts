import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';
import { SanremoPrediction } from '../../../core/sanremo/sanremo-advanced.models';

@Component({ standalone: true, imports: [CommonModule, FormsModule], templateUrl: './sanremo-advanced-predictions.component.html', styleUrls: ['./sanremo-advanced-predictions.component.css'] })
export class SanremoAdvancedPredictionsComponent implements OnInit {
  private api = inject(SanremoAdvancedApiService);
  editionYear = new Date().getFullYear();
  prediction: SanremoPrediction = { editionYear: this.editionYear, top5: [] };
  saved = false;
  ngOnInit() { this.load(); }
  load() { this.api.myPrediction(this.editionYear).subscribe(r => { if (r.prediction) this.prediction = r.prediction; }); }
  updateTop5(value: string): void {
    this.prediction.top5 = String(value)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  save() {
    this.prediction.editionYear = this.editionYear;
    this.api.savePrediction(this.prediction).subscribe(r => {
      this.prediction = r.prediction;
      this.saved = true;
    });
  }
}

