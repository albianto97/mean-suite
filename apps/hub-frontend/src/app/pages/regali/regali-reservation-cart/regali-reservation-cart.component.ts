import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ToastService } from '../../../ui/toast/toast.service';
import { RegaliReservationService } from '../../../core/regali/regali-reservation.service';
import { RegaliReservationItem } from '../../../core/regali/regali-models';

@Component({
  selector: 'app-regali-reservation-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './regali-reservation-cart.component.html',
  styleUrl: './regali-reservation-cart.component.css',
})
export class RegaliReservationCartComponent implements OnInit {
  private reservationService = inject(RegaliReservationService);
  private toast = inject(ToastService);

  products: RegaliReservationItem[] = [];
  loading = true;

  ngOnInit(): void {
    this.loadReservations();
  }

  get totalReservedItems(): number {
    return this.products.reduce((sum, item) => sum + (item.quantity || 0), 0);
  }

  loadReservations(): void {
    this.loading = true;

    this.reservationService.getMyReservations().subscribe({
      next: (res) => {
        this.products = res.products || [];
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
        this.products = this.products.filter((p) => p.productId?._id !== productId);
        this.toast.success?.('Prodotto rimosso dalle prenotazioni.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore nel rilascio del prodotto.', 'Regali');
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

    this.reservationService.clearReservations().subscribe({
      next: () => {
        this.products = [];
        this.toast.success?.('Prenotazioni svuotate.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore nello svuotamento prenotazioni.', 'Regali');
      }
    });
  }
}