import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PackingItem, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

@Component({
  standalone: true,
  selector: 'app-valigia-detail',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './valigia-detail.component.html',
  styleUrls: ['./valigia-detail.component.css']
})
export class ValigiaDetailComponent implements OnInit {
  private api = inject(ValigiaApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  trip?: ValigiaTrip;
  newLabel = '';
  newQty = 1;

  ngOnInit() { this.load(); }
  load() {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      console.error('[valigia-detail] id mancante');
      return;
    }

    this.api.getTrip(id).subscribe({
      next: ({ trip }) => {
        console.log('[valigia-detail] trip ricevuto', trip);
        this.trip = trip;
      },
      error: (err) => {
        console.error('[valigia-detail] errore getTrip', err);
      },
    });
  }

  grouped() {
    const groups = new Map<string, PackingItem[]>();
    for (const item of this.trip?.items || []) groups.set(item.category, [...(groups.get(item.category) || []), item]);
    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  }
  saveItems() { if (this.trip) this.api.updateItems(this.trip._id, this.trip.items).subscribe(({ trip }) => this.trip = trip); }
  addItem() {
    if (!this.trip || !this.newLabel.trim()) return;
    this.trip.items.push({ key: this.newLabel.toLowerCase().replace(/\s+/g, '-'), label: this.newLabel, qty: this.newQty || 1, category: 'extra', checked: false, custom: true });
    this.newLabel = ''; this.newQty = 1; this.saveItems();
  }
  deleteItem(item: PackingItem) { if (!this.trip) return; this.trip.items = this.trip.items.filter(i => i !== item); this.saveItems(); }
  regenerate() { if (this.trip) this.api.updateTrip(this.trip._id, { regenerate: true }).subscribe(({ trip }) => this.trip = trip); }
  duplicate() { if (this.trip) this.api.duplicateTrip(this.trip._id).subscribe(({ trip }) => this.router.navigate(['/valigia', trip._id])); }
  remove() { if (this.trip && confirm('Eliminare questo viaggio?')) this.api.deleteTrip(this.trip._id).subscribe(() => this.router.navigate(['/valigia'])); }
}
