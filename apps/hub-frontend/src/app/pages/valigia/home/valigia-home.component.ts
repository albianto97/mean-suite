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
  loading = false;
  errorMessage = '';

  private readonly onTripCreated = ({ trip }: { trip: ValigiaTrip }) => {
    if (!trip?._id) return;

    const exists = this.trips.some((current) => current._id === trip._id);
    this.trips = exists
      ? this.trips.map((current) => (current._id === trip._id ? trip : current))
      : [trip, ...this.trips];
  };

  private readonly onTripDuplicated = ({ trip }: { trip: ValigiaTrip }) => {
    this.onTripCreated({ trip });
  };

  private readonly onTripUpdated = ({ trip }: { trip: ValigiaTrip }) => {
    if (!trip?._id) return;
    this.trips = this.trips.map((current) => (current._id === trip._id ? trip : current));
  };

  private readonly onTripShared = ({ trip }: { trip: ValigiaTrip }) => {
    this.onTripCreated({ trip });
  };

  private readonly onTripDeleted = ({ tripId }: { tripId: string }) => {
    if (!tripId) return;
    this.trips = this.trips.filter((trip) => trip._id !== tripId);
  };

  ngOnInit(): void {
    this.loadTrips();
    this.registerRealtimeEvents();
  }

  ngOnDestroy(): void {
    this.sockets.off('valigia:trip-created', this.onTripCreated);
    this.sockets.off('valigia:trip-duplicated', this.onTripDuplicated);
    this.sockets.off('valigia:trip-updated', this.onTripUpdated);
    this.sockets.off('valigia:trip-shared', this.onTripShared);
    this.sockets.off('valigia:trip-deleted', this.onTripDeleted);
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadTrips(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api
      .listTrips()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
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

  isOwner(trip: ValigiaTrip): boolean {
    return String(trip.userId) === String(this.userStore.user()?.sub);
  }

  private registerRealtimeEvents(): void {
    this.sockets.onValigiaTripCreated(this.onTripCreated);
    this.sockets.onValigiaTripDuplicated(this.onTripDuplicated);
    this.sockets.onValigiaTripUpdated(this.onTripUpdated);
    this.sockets.onValigiaTripShared(this.onTripShared);
    this.sockets.onValigiaTripDeleted(this.onTripDeleted);
  }
}
