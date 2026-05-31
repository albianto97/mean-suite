import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';
import { PackingItem, ValigiaSharedUser, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';
import { UserStore } from '../../../core/auth/user-store.service';
import { SocketService } from '../../../core/socket/socket.service';

function unwrapTrip(response: { trip: ValigiaTrip } | ValigiaTrip | any): ValigiaTrip | undefined {
  return response?.trip ?? response;
}

@Component({
  standalone: true,
  selector: 'app-valigia-detail',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './valigia-detail.component.html',
  styleUrls: ['./valigia-detail.component.css'],
})
export class ValigiaDetailComponent implements OnInit, OnDestroy {
  private readonly api = inject(ValigiaApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userStore = inject(UserStore);
  private readonly sockets = inject(SocketService);
  private readonly destroy$ = new Subject<void>();

  trip?: ValigiaTrip;
  groupedItems: { category: string; items: PackingItem[] }[] = [];

  loading = false;
  errorMessage = '';
  shareMessage = '';
  saving = false;
  sharing = false;

  newLabel = '';
  newQty = 1;
  shareUsername = '';

  private readonly onTripUpdated = ({ trip }: { trip: ValigiaTrip }) => {
    if (!trip?._id || trip._id !== this.trip?._id) return;
    this.trip = trip;
    this.refreshGroupedItems();
  };

  private readonly onTripShared = ({ trip }: { trip: ValigiaTrip; sharedWith?: ValigiaSharedUser[] }) => {
    if (!trip?._id || trip._id !== this.trip?._id) return;
    this.trip = trip;
    this.refreshGroupedItems();
  };

  private readonly onTripDeleted = ({ tripId }: { tripId: string }) => {
    if (tripId && tripId === this.trip?._id) this.router.navigate(['/valigia']);
  };

  ngOnInit(): void {
    this.registerRealtimeEvents();

    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params.get('id');

      if (!id) {
        this.errorMessage = 'ID viaggio mancante.';
        this.loading = false;
        return;
      }

      this.load(id);
    });
  }

  ngOnDestroy(): void {
    this.sockets.off('valigia:trip-updated', this.onTripUpdated);
    this.sockets.off('valigia:trip-shared', this.onTripShared);
    this.sockets.off('valigia:trip-deleted', this.onTripDeleted);
    this.destroy$.next();
    this.destroy$.complete();
  }

  get currentUserId(): string {
    return this.userStore.user()?.sub || '';
  }

  get isOwner(): boolean {
    return Boolean(this.trip) && String(this.trip?.userId) === String(this.currentUserId);
  }

  get sharedWith(): ValigiaSharedUser[] {
    return this.trip?.sharedWith || [];
  }

  load(id: string): void {
    this.loading = true;
    this.errorMessage = '';
    this.shareMessage = '';
    this.trip = undefined;
    this.groupedItems = [];

    this.api
      .getTrip(id)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (response) => {
          const trip = unwrapTrip(response);

          if (!trip?._id || !trip?.answers) {
            console.error('[valigia-detail] risposta non valida', response);
            this.errorMessage = 'Risposta viaggio non valida dal backend.';
            return;
          }

          this.trip = trip;
          this.refreshGroupedItems();
        },
        error: (err) => {
          console.error('[valigia-detail] errore getTrip', err);
          this.errorMessage = err?.error?.message || 'Errore durante il caricamento del viaggio.';
        },
      });
  }

  private refreshGroupedItems(): void {
    const groups = new Map<string, PackingItem[]>();

    for (const item of this.trip?.items || []) {
      const category = item.category || 'extra';
      groups.set(category, [...(groups.get(category) || []), item]);
    }

    this.groupedItems = Array.from(groups.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }

  saveItems(): void {
    if (!this.trip || this.saving) return;

    this.saving = true;
    this.errorMessage = '';

    this.api.updateItems(this.trip._id, this.trip.items).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
        this.refreshGroupedItems();
        this.saving = false;
      },
      error: (err) => {
        console.error('[valigia-detail] errore updateItems', err);
        this.errorMessage = err?.error?.message || 'Errore durante il salvataggio della lista.';
        this.saving = false;
      },
    });
  }

  addItem(): void {
    if (!this.trip || !this.newLabel.trim() || this.saving) return;

    const label = this.newLabel.trim();

    this.trip.items.push({
      key: label.toLowerCase().replace(/\s+/g, '-'),
      label,
      qty: this.newQty || 1,
      category: 'extra',
      checked: false,
      custom: true,
    });

    this.newLabel = '';
    this.newQty = 1;
    this.refreshGroupedItems();
    this.saveItems();
  }

  deleteItem(item: PackingItem): void {
    if (!this.trip || this.saving) return;

    this.trip.items = this.trip.items.filter((i) => i !== item);
    this.refreshGroupedItems();
    this.saveItems();
  }

  regenerate(): void {
    if (!this.trip || this.saving) return;

    this.saving = true;
    this.errorMessage = '';

    this.api.updateTrip(this.trip._id, { regenerate: true }).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
        this.refreshGroupedItems();
        this.saving = false;
      },
      error: (err) => {
        console.error('[valigia-detail] errore regenerate', err);
        this.errorMessage = err?.error?.message || 'Errore durante la rigenerazione.';
        this.saving = false;
      },
    });
  }

  duplicate(): void {
    if (!this.trip || this.saving) return;

    this.saving = true;
    this.errorMessage = '';

    this.api.duplicateTrip(this.trip._id).subscribe({
      next: ({ trip }) => {
        this.router.navigate(['/valigia', trip._id]);
      },
      error: (err) => {
        console.error('[valigia-detail] errore duplicate', err);
        this.errorMessage = err?.error?.message || 'Errore durante la duplicazione.';
        this.saving = false;
      },
    });
  }

  shareTrip(): void {
    if (!this.trip || !this.shareUsername.trim() || this.sharing || !this.isOwner) return;

    this.sharing = true;
    this.errorMessage = '';
    this.shareMessage = '';

    this.api.shareTrip(this.trip._id, this.shareUsername.trim()).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
        this.shareUsername = '';
        this.shareMessage = 'Valigia condivisa correttamente.';
        this.sharing = false;
      },
      error: (err) => {
        console.error('[valigia-detail] errore shareTrip', err);
        this.errorMessage = err?.error?.message || 'Errore durante la condivisione.';
        this.sharing = false;
      },
    });
  }

  unshareTrip(userId: string): void {
    if (!this.trip || this.sharing || !this.isOwner) return;

    this.sharing = true;
    this.errorMessage = '';
    this.shareMessage = '';

    this.api.unshareTrip(this.trip._id, userId).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
        this.shareMessage = 'Condivisione rimossa.';
        this.sharing = false;
      },
      error: (err) => {
        console.error('[valigia-detail] errore unshareTrip', err);
        this.errorMessage = err?.error?.message || 'Errore durante la rimozione della condivisione.';
        this.sharing = false;
      },
    });
  }

  remove(): void {
    if (!this.trip || this.saving || !this.isOwner || !confirm('Eliminare questo viaggio?')) return;

    this.saving = true;
    this.errorMessage = '';

    this.api.deleteTrip(this.trip._id).subscribe({
      next: () => {
        this.router.navigate(['/valigia']);
      },
      error: (err) => {
        console.error('[valigia-detail] errore delete', err);
        this.errorMessage = err?.error?.message || 'Errore durante l’eliminazione.';
        this.saving = false;
      },
    });
  }

  private registerRealtimeEvents(): void {
    this.sockets.onValigiaTripUpdated(this.onTripUpdated);
    this.sockets.onValigiaTripShared(this.onTripShared);
    this.sockets.onValigiaTripDeleted(this.onTripDeleted);
  }
}
