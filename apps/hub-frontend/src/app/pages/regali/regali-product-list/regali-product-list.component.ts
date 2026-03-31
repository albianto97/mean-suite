import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { RegaliProductService } from '../../../core/regali/regali-product.service';
import { RegaliReservationService } from '../../../core/regali/regali-reservation.service';
import { RegaliProduct } from '../../../core/regali/regali-models';
import { RegaliStore } from '../../../core/regali/regali-store.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-regali-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './regali-product-list.component.html',
  styleUrls: ['./regali-product-list.component.css'],
})
export class RegaliProductListComponent implements OnInit {
  private productService = inject(RegaliProductService);
  private reservationService = inject(RegaliReservationService);
  private store = inject(RegaliStore);
  public auth = inject(AuthService);
  private toast = inject(ToastService);

  products = this.store.products;
  reservedIds = this.store.reservedIds;

  loading = true;
  error = '';

  pageSizeOptions = [6, 12, 24];
  pageSize = 6;
  currentPage = 1;
  totalPages = 1;

  isAdmin = computed(() => this.auth.isAdmin());

  ngOnInit(): void {
    this.loadProducts();

    if (this.auth.isLoggedIn()) {
      this.loadMyReservations();
    } else {
      this.store.clearReservations();
    }
  }

  loadProducts(page = this.currentPage, limit = this.pageSize): void {
    this.loading = true;
    this.error = '';

    this.productService.getProducts(page, limit).subscribe({
      next: (res) => {
        this.store.setProducts(res.products || []);
        this.totalPages = res.totalPages;
        this.currentPage = res.currentPage;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Errore nel caricamento prodotti.';
        this.loading = false;
        this.toast.warning('Errore nel caricamento prodotti', 'Regali');
      }
    });
  }

  loadMyReservations(): void {
    this.reservationService.getMyReservations().subscribe({
      next: (res) => {
        this.store.setReservations(res.products || []);
      },
      error: () => {
        this.store.clearReservations();
      }
    });
  }

  isReserved(productId?: string): boolean {
    return this.store.isReserved(productId);
  }

  getAvailable(product: RegaliProduct): number {
    return this.store.getAvailable(product);
  }

  openLink(url?: string): void {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadProducts(this.currentPage, this.pageSize);
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadProducts(this.currentPage, this.pageSize);
    }
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadProducts(1, size);
  }

  toggleReservation(product: RegaliProduct): void {
    if (!this.auth.isLoggedIn()) {
      this.toast.warning('Devi accedere per prenotare.', 'Accesso richiesto');
      return;
    }

    if (!product._id) return;

    const productId = product._id;
    const reserved = this.isReserved(productId);
    const available = this.getAvailable(product);

    if (!reserved && available <= 0) {
      this.toast.warning('Prodotto esaurito.', 'Regali');
      return;
    }

    if (reserved) {
      this.reservationService.removeProduct(productId).subscribe({
        next: () => {
          this.store.updateProductReservation(productId, -1);
          this.loadMyReservations();
          this.toast.success?.('Prenotazione rimossa.', 'Regali');
        },
        error: () => {
          this.toast.warning('Errore nel rilascio del prodotto.', 'Regali');
        }
      });
      return;
    }

    this.reservationService.addProduct(productId).subscribe({
      next: () => {
        this.store.updateProductReservation(productId, 1);
        this.loadMyReservations();
        this.toast.success?.('Prodotto prenotato.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore nella prenotazione.', 'Regali');
      }
    });
  }
}