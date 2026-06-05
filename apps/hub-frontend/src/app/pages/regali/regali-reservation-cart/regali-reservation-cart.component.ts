import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { ToastService } from '../../../ui/toast/toast.service';
import { RegaliReservationService } from '../../../core/regali/regali-reservation.service';
import { RegaliStore } from '../../../core/regali/regali-store.service';

@Component({
  selector: 'app-regali-reservation-cart',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './regali-reservation-cart.component.html',
  styleUrls: ['./regali-reservation-cart.component.css'],
})
export class RegaliReservationCartComponent implements OnInit {
  private reservationService = inject(RegaliReservationService);
  private store = inject(RegaliStore);
  private toast = inject(ToastService);

  products = this.store.reservations;
  loading = true;
  purchaseDrafts: Record<string, number | null> = {};

  ngOnInit(): void {
    this.loadReservations();
  }

  get totalReservedItems(): number {
    return this.products().reduce((sum, item) => sum + (item.quantity || 0), 0);
  }

  loadReservations(): void {
    this.loading = true;

    this.reservationService.getMyReservations().subscribe({
      next: (res) => {
        this.store.setReservations(res.products || []);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toast.warning('Errore nel caricamento delle prenotazioni.', 'Regali');
      }
    });
  }

  removeItem(productId?: string): void {
    if (!productId) return;

    this.reservationService.removeProduct(productId).subscribe({
      next: () => {
        this.store.removeReservationItem(productId);
        this.store.updateProductReservation(productId, -1);
        this.toast.success?.('Prodotto rimosso dalle prenotazioni.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore nel rilascio del prodotto.', 'Regali');
      }
    });
  }

  markPurchased(productId?: string): void {
    if (!productId) return;
    const amount = Number(this.purchaseDrafts[productId] || 0);
    if (!amount || amount <= 0) {
      this.toast.warning('Inserisci un importo valido.', 'Regali');
      return;
    }

    this.reservationService.markPurchased(productId, amount).subscribe({
      next: (res) => {
        this.store.setReservations(res.reservation?.products || []);
        this.toast.success?.('Acquisto registrato nelle spese.', 'Regali');
      },
      error: (e) => {
        this.toast.warning(e?.error?.error || 'Errore nella registrazione acquisto.', 'Regali');
      }
    });
  }

  openLink(url?: string): void {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  clearAll(): void {
    const confirmed = window.confirm('Vuoi davvero svuotare tutte le prenotazioni?');
    if (!confirmed) return;

    const reservedItems = this.products();

    this.reservationService.clearReservations().subscribe({
      next: () => {
        for (const item of reservedItems) {
          const productId = item.productId?._id;
          if (!productId) continue;
          this.store.updateProductReservation(productId, -(item.quantity || 0));
        }

        this.store.clearReservations();
        this.toast.success?.('Prenotazioni svuotate.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore nello svuotamento prenotazioni.', 'Regali');
      }
    });
  }
}