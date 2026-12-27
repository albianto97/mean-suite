import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';
import { PackingItem, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

function unwrapTrip(response: { trip: ValigiaTrip } | ValigiaTrip | any): ValigiaTrip | undefined {
  return response?.trip ?? response;
}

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

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params.get('id');

      if (!id) {
        this.errorMessage = 'ID viaggio mancante.';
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
            console.error('[valigia-checklist] risposta non valida', response);
            this.errorMessage = 'Risposta viaggio non valida dal backend.';
            return;
          }

          this.trip = trip;
        },
        error: (err) => {
          console.error('[valigia-checklist] errore getTrip', err);
          this.errorMessage = err?.error?.message || 'Errore durante il caricamento della checklist.';
        },
      });
  }

  checked(): number {
    return this.trip?.items.filter((i) => i.checked).length || 0;
  }

  progress(): number {
    return this.trip?.items.length ? Math.round((this.checked() / this.trip.items.length) * 100) : 0;
  }

  grouped(): { category: string; items: PackingItem[] }[] {
    const groups = new Map<string, PackingItem[]>();

    for (const item of this.trip?.items || []) {
      const category = item.category || 'extra';
      groups.set(category, [...(groups.get(category) || []), item]);
    }

    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  }

  toggle(item: PackingItem, event: Event): void {
    if (!this.trip || !item._id) return;

    const checked = (event.target as HTMLInputElement).checked;

    this.api.checkItem(this.trip._id, item._id, checked).subscribe({
      next: ({ trip }) => {
        this.trip = trip;
      },
      error: (err) => {
        console.error('[valigia-checklist] errore checkItem', err);
        this.errorMessage = err?.error?.message || 'Errore durante il salvataggio della checklist.';
      },
    });
  }
}
