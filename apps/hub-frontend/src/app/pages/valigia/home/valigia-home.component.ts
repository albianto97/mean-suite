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
  styleUrls: ['./valigia-home.component.css']
})
export class ValigiaHomeComponent implements OnInit {
  private api = inject(ValigiaApiService);
  trips: ValigiaTrip[] = [];
  ngOnInit() { this.api.listTrips().subscribe(({ trips }) => this.trips = trips); }
  checked(trip: ValigiaTrip) { return trip.items.filter(i => i.checked).length; }
  progress(trip: ValigiaTrip) { return trip.items.length ? Math.round(this.checked(trip) / trip.items.length * 100) : 0; }
}
