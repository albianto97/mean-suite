import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ToastService } from '../../../ui/toast/toast.service';
import {RegaliReservationService} from "../../../core/regali/regali-reservation.service";
import {RegaliReservationItem} from "../../../core/regali/regali-models";

@Component({
  selector: 'app-regali-reservation-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './regali-reservation-cart.component.html',
})
export class RegaliReservationCartComponent implements OnInit {
  private reservationService = inject(RegaliReservationService);
  private toast = inject(ToastService);

  products: RegaliReservationItem[] = [];
  loading = true;

  ngOnInit(): void {
    this.loadReservations();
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
      },
      error: () => {
        this.toast.warning('Errore nel rilascio del prodotto.', 'Regali');
      }
    });
  }

  clearAll(): void {
    const confirmed = window.confirm('Vuoi davvero svuotare tutte le prenotazioni?');
    if (!confirmed) return;

    this.reservationService.clearReservations().subscribe({
      next: () => {
        this.products = [];
      },
      error: () => {
        this.toast.warning('Errore nello svuotamento prenotazioni.', 'Regali');
      }
    });
  }
}