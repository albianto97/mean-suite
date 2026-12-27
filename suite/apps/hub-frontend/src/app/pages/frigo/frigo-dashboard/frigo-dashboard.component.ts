import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FrigoService } from '../../../core/frigo/frigo.service';
import { FrigoStore } from '../../../core/frigo/frigo.store';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-frigo-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './frigo-dashboard.component.html',
  styleUrls: ['./frigo-dashboard.component.css'],
})
export class FrigoDashboardComponent {
  private frigo = inject(FrigoService);
  private store = inject(FrigoStore);
  private toast = inject(ToastService);

  stats = this.store.stats;
  expiringSoon = this.store.expiringSoon;
  expired = this.store.expired;
  shoppingList = this.store.shoppingListItems;
  lowStock = this.store.lowStockItems;
  loaded = this.store.loaded;
  products = this.store.products;

  categoryBreakdown = computed(() => {
    const map = new Map<string, number>();

    for (const p of this.products()) {
      const key = (p.category || 'Senza categoria').trim() || 'Senza categoria';
      map.set(key, (map.get(key) || 0) + 1);
    }

    return Array.from(map.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count);
  });

  ngOnInit() {
    if (!this.loaded()) {
      this.load();
    }
  }

  addExpense(productId: string, name: string) {
    const value = window.prompt(`Importo spesa per ${name}`);
    const amount = Number(value);
    if (!amount || amount <= 0) return;
    this.frigo.addExpense(productId, { amount, description: 'Spesa' }).subscribe({
      next: () => this.toast.success('Spesa registrata nel progetto Spese', 'Frigo'),
      error: (e) => this.toast.error(e?.error?.error || 'Non è stato possibile registrare la spesa', 'Frigo'),
    });
  }

  load() {
    this.frigo.getDashboard().subscribe({
      next: (res) => {
        this.store.setProducts(res.products);
      },
      error: () => {
        this.toast.error('Errore caricamento dashboard frigo', 'Frigo');
      },
    });
  }
}
