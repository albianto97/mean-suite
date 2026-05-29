import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PackingItem, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

@Component({
  standalone: true,
  selector: 'app-valigia-checklist',
  imports: [CommonModule, RouterLink],
  templateUrl: './valigia-checklist.component.html',
  styleUrls: ['./valigia-checklist.component.css']
})
export class ValigiaChecklistComponent implements OnInit {
  private api = inject(ValigiaApiService);
  private route = inject(ActivatedRoute);
  trip?: ValigiaTrip;
  ngOnInit() { this.api.getTrip(this.route.snapshot.paramMap.get('id')!).subscribe(({ trip }) => this.trip = trip); }
  checked() { return this.trip?.items.filter(i => i.checked).length || 0; }
  progress() { return this.trip?.items.length ? Math.round(this.checked() / this.trip.items.length * 100) : 0; }
  grouped() {
    const groups = new Map<string, PackingItem[]>();
    for (const item of this.trip?.items || []) groups.set(item.category, [...(groups.get(item.category) || []), item]);
    return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  }
  toggle(item: PackingItem, event: Event) {
    if (!this.trip || !item._id) return;
    const checked = (event.target as HTMLInputElement).checked;
    this.api.checkItem(this.trip._id, item._id, checked).subscribe(({ trip }) => this.trip = trip);
  }
}
