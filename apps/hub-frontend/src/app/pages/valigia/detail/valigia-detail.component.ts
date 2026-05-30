import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';
import { PackingItem, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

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
  private readonly destroy$ = new Subject<void>();

  trip?: ValigiaTrip;
  groupedItems: { category: string; items: PackingItem[] }[] = [];

  loading = false;
  errorMessage = '';
  saving = false;

  newLabel = '';
  newQty = 1;

  ngOnInit(): void {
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
    this.destroy$.next();
    this.destroy$.complete();
  }

  load(id: string): void {
    this.loading = true;
    this.errorMessage = '';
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

  remove(): void {
    if (!this.trip || this.saving || !confirm('Eliminare questo viaggio?')) return;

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
}