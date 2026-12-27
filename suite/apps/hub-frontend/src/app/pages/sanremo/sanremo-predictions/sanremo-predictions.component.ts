import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { SanremoArtist } from '../../../core/sanremo/sanremo.models';

@Component({
  selector: 'app-sanremo-predictions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sanremo-predictions.component.html',
  styleUrls: ['./sanremo-predictions.component.css'],
})
export class SanremoPredictionsComponent implements OnInit {
  private readonly api = inject(SanremoApiService);

  artists: SanremoArtist[] = [];
  winner: string | null = null;
  top5: (string | null)[] = [null, null, null, null, null];
  notes = '';
  saved = false;

  ngOnInit(): void {
    this.api.listArtists().subscribe((r) => {
      this.artists = r.artists.filter((artist) => artist.active);
    });
  }

  save(): void {
    this.api
      .savePrediction({
        winnerArtistId: this.winner,
        top5: this.top5.filter(Boolean) as string[],
        notes: this.notes,
      })
      .subscribe(() => (this.saved = true));
  }
}
