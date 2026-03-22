import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { RegaliProductService } from '../../../core/regali/regali-product.service';
import { RegaliReservationService } from '../../../core/regali/regali-reservation.service';
import { RegaliProduct } from '../../../core/regali/regali-models';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-regali-product-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './regali-product-list.component.html',
  styleUrl: './regali-product-list.component.css',
})
export class RegaliProductListComponent implements OnInit {
  private productService = inject(RegaliProductService);
  private reservationService = inject(RegaliReservationService);
  public auth = inject(AuthService);
  private toast = inject(ToastService);

  products: RegaliProduct[] = [];
  reservedIds: string[] = [];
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
    }
  }

  loadProducts(page = this.currentPage, limit = this.pageSize): void {
    this.loading = true;
    this.error = '';

    this.productService.getProducts(page, limit).subscribe({
      next: (res) => {
        this.products = res.products;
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
        this.reservedIds = res.products?.map((p) => p.productId?._id || '').filter(Boolean) || [];
      },
      error: () => {
        this.reservedIds = [];
      }
    });
  }

  isReserved(productId?: string): boolean {
    return !!productId && this.reservedIds.includes(productId);
  }

  getAvailable(product: RegaliProduct): number {
    return Math.max(0, product.stock - product.reserved);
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

    const available = this.getAvailable(product);

    if (this.isReserved(product._id)) {
      this.reservationService.removeProduct(product._id).subscribe({
        next: () => {
          product.reserved = Math.max(0, product.reserved - 1);
          this.reservedIds = this.reservedIds.filter((id) => id !== product._id);
          this.toast.success?.('Prenotazione rimossa.', 'Regali');
        },
        error: () => {
          this.toast.warning('Errore nel rilascio del prodotto.', 'Regali');
        }
      });
      return;
    }

    if (available <= 0) {
      this.toast.warning('Prodotto esaurito.', 'Regali');
      return;
    }

    this.reservationService.addProduct(product._id).subscribe({
      next: () => {
        product.reserved += 1;
        this.reservedIds = [...this.reservedIds, product._id!];
        this.toast.success?.('Prodotto prenotato.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore nella prenotazione.', 'Regali');
      }
    });
  }
}