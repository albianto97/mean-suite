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

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.number = Number(params.get('number') || 1);
      this.load();
    });
  }

  load(): void {
    this.errorMessage = '';

    this.api.getNight(this.number).subscribe({
      next: (r) => (this.night = r.night),
      error: (err) => (this.errorMessage = err?.error?.message || 'Errore caricamento serata.'),
    });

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
      next: () => (this.savingKey = ''),
      error: (err) => {
        this.savingKey = '';
        this.errorMessage = err?.error?.message || 'Errore salvataggio voto.';
      },
    });
  }
}
