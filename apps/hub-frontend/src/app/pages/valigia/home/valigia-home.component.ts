import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

@Component({
  standalone: true,
  selector: 'app-valigia-home',
  imports: [CommonModule, RouterLink],
  templateUrl: './valigia-home.component.html',
  styleUrls: ['./valigia-home.component.css'],
})
export class ValigiaHomeComponent implements OnInit {
  private readonly api = inject(ValigiaApiService);

  trips: ValigiaTrip[] = [];
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loading = true;

    this.api.listTrips().subscribe({
      next: ({ trips }) => {
        this.trips = trips;
        this.loading = false;
      },
      error: (err) => {
        console.error('[valigia-home] errore listTrips', err);
        this.errorMessage = err?.error?.message || 'Errore durante il caricamento dei viaggi.';
        this.loading = false;
      },
    });
  }

  checked(trip: ValigiaTrip): number {
    return trip.items.filter((i) => i.checked).length;
  }

  progress(trip: ValigiaTrip): number {
    return trip.items.length ? Math.round((this.checked(trip) / trip.items.length) * 100) : 0;
  }
}
