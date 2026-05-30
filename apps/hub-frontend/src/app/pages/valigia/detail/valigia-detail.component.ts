import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, filter, switchMap, takeUntil } from 'rxjs';
import { PackingItem, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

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
  loading = false;
  errorMessage = '';
  saving = false;
  newLabel = '';
  newQty = 1;

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        takeUntil(this.destroy$),
        filter((params) => !!params.get('id')),
        switchMap((params) => {
          this.loading = true;
          this.errorMessage = '';
          return this.api.getTrip(params.get('id')!);
        })
      )
      .subscribe({
        next: ({ trip }) => {
          this.trip = trip;
          this.loading = false;
        },
        error: (err) => {
          console.error('[valigia-detail] errore getTrip', err);
          this.errorMessage = err?.error?.message || 'Errore durante il caricamento del viaggio.';
          this.loading = false;
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  grouped() {
    const groups = new Map<string, PackingItem[]>();

    for (const item of this.trip?.items || []) {
      groups.set(item.category, [...(groups.get(item.category) || []), item]);
    }

    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  }

  saveItems(): void {
    if (!this.trip || this.saving) return;

    this.saving = true;
    this.api.updateItems(this.trip._id, this.trip.items).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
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
    if (!this.trip || !this.newLabel.trim()) return;

    this.trip.items.push({
      key: this.newLabel.toLowerCase().trim().replace(/\s+/g, '-'),
      label: this.newLabel.trim(),
      qty: this.newQty || 1,
      category: 'extra',
      checked: false,
      custom: true,
    });

    this.newLabel = '';
    this.newQty = 1;
    this.saveItems();
  }

  deleteItem(item: PackingItem): void {
    if (!this.trip) return;

    this.trip.items = this.trip.items.filter((i) => i !== item);
    this.saveItems();
  }

  regenerate(): void {
    if (!this.trip || this.saving) return;

    this.saving = true;
    this.api.updateTrip(this.trip._id, { regenerate: true }).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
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
    this.api.duplicateTrip(this.trip._id).subscribe({
      next: ({ trip }) => this.router.navigate(['/valigia', trip._id]),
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
    this.api.deleteTrip(this.trip._id).subscribe({
      next: () => this.router.navigate(['/valigia']),
      error: (err) => {
        console.error('[valigia-detail] errore delete', err);
        this.errorMessage = err?.error?.message || 'Errore durante l’eliminazione.';
        this.saving = false;
      },
    });
  }
}
