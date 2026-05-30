import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, filter, switchMap, takeUntil } from 'rxjs';
import { PackingItem, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

@Component({
  standalone: true,
  selector: 'app-valigia-checklist',
  imports: [CommonModule, RouterLink],
  templateUrl: './valigia-checklist.component.html',
  styleUrls: ['./valigia-checklist.component.css'],
})
export class ValigiaChecklistComponent implements OnInit, OnDestroy {
  private readonly api = inject(ValigiaApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy$ = new Subject<void>();

  trip?: ValigiaTrip;
  loading = false;
  errorMessage = '';
  savingItemId: string | null = null;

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
          console.error('[valigia-checklist] errore getTrip', err);
          this.errorMessage = err?.error?.message || 'Errore durante il caricamento della checklist.';
          this.loading = false;
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  checked(): number {
    return this.trip?.items.filter((i) => i.checked).length || 0;
  }

  progress(): number {
    return this.trip?.items.length ? Math.round((this.checked() / this.trip.items.length) * 100) : 0;
  }

  grouped() {
    const groups = new Map<string, PackingItem[]>();

    for (const item of this.trip?.items || []) {
      groups.set(item.category, [...(groups.get(item.category) || []), item]);
    }

    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  }

  toggle(item: PackingItem, event: Event): void {
    if (!this.trip || !item._id) return;

    const checked = (event.target as HTMLInputElement).checked;
    this.savingItemId = item._id;

    this.api.checkItem(this.trip._id, item._id, checked).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
        this.savingItemId = null;
      },
      error: (err) => {
        console.error('[valigia-checklist] errore checkItem', err);
        this.errorMessage = err?.error?.message || 'Errore durante il salvataggio.';
        this.savingItemId = null;
      },
    });
  }
}
