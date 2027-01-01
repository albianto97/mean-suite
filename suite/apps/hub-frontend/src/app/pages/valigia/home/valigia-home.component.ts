import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';
import { SocketService } from '../../../core/socket/socket.service';
import { UserStore } from '../../../core/auth/user-store.service';

@Component({
  standalone: true,
  selector: 'app-valigia-home',
  imports: [CommonModule, RouterLink],
  templateUrl: './valigia-home.component.html',
  styleUrls: ['./valigia-home.component.css'],
})
export class ValigiaHomeComponent implements OnInit, OnDestroy {
  private readonly api = inject(ValigiaApiService);
  private readonly sockets = inject(SocketService);
  private readonly userStore = inject(UserStore);
  private readonly destroy$ = new Subject<void>();

  trips: ValigiaTrip[] = [];
  archive=false;
  get upcoming(){
   const now=new Date().toLocaleDateString('sv-SE');
   return this.trips.filter(t=>{
     const start=t.answers.startDate;
     const past=!!start&&new Date(Date.parse(start.slice(0,10))+t.answers.days*86400000).toISOString().slice(0,10)<=now;
     return past===this.archive
   })
  }
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.load();
    this.registerSocketEvents();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.sockets.off('valigia:trip-created');
    this.sockets.off('valigia:trip-updated');
    this.sockets.off('valigia:trip-deleted');
    this.sockets.off('valigia:trip-shared');
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api.listTrips().pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ trips }) => {
        this.trips = trips;
        this.loading = false;
      },
      error: (err) => {
        console.error('[valigia-home] errore listTrips', err);
        this.errorMessage = err?.error?.message || 'Errore durante il caricamento delle valigie.';
        this.loading = false;
      },
    });
  }

  private registerSocketEvents(): void {
    this.sockets.onValigiaTripCreated(({ trip }) => this.upsertTrip(trip));
    this.sockets.onValigiaTripUpdated(({ trip }) => this.upsertTrip(trip));
    this.sockets.onValigiaTripShared(({ trip }) => this.upsertTrip(trip));
    this.sockets.onValigiaTripDeleted(({ tripId }) => {
      if (tripId) this.trips = this.trips.filter((trip) => trip._id !== tripId);
    });
  }

  private upsertTrip(trip?: ValigiaTrip): void {
    if (!trip?._id) return;
    const index = this.trips.findIndex((item) => item._id === trip._id);
    if (index >= 0) {
      this.trips = this.trips.map((item) => (item._id === trip._id ? trip : item));
      return;
    }
    this.trips = [trip, ...this.trips];
  }

  checked(trip: ValigiaTrip): number {
    return trip.items.filter((item) => item.checked).length;
  }

  progress(trip: ValigiaTrip): number {
    return trip.items.length ? Math.round((this.checked(trip) / trip.items.length) * 100) : 0;
  }

  isShared(trip: ValigiaTrip): boolean {
    return String(trip.userId) !== String(this.userStore.user()?.sub);
  }
}
