import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { ToastService } from '../../../ui/toast/toast.service';
import { RegaliProductService } from '../../../core/regali/regali-product.service';
import { RegaliProduct } from '../../../core/regali/regali-models';

@Component({
  selector: 'app-regali-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './regali-admin-panel.component.html',
  styleUrls: ['./regali-admin-panel.component.css'],
})
export class RegaliAdminPanelComponent implements OnInit {
  private productService = inject(RegaliProductService);
  private router = inject(Router);
  private toast = inject(ToastService);

  products: RegaliProduct[] = [];
  loading = true;
  error = '';

  searchTerm = '';

  pageSizeOptions = [6, 12, 24, 50];
  pageSize = 12;
  currentPage = 1;
  totalPages = 1;

  ngOnInit(): void {
    this.loadProducts();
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
        this.error = err.error?.error || 'Errore durante il caricamento prodotti.';
        this.loading = false;
      }
    });
  }

  get filteredProducts(): RegaliProduct[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.products;

    return this.products.filter((p) =>
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term)
    );
  }

  get totalVisibleReserved(): number {
    return this.filteredProducts.reduce((sum, p) => sum + (p.reserved || 0), 0);
  }

  get totalVisibleStock(): number {
    return this.filteredProducts.reduce((sum, p) => sum + (p.stock || 0), 0);
  }

  get totalVisibleAvailable(): number {
    return this.filteredProducts.reduce(
        (sum, p) => sum + Math.max(0, (p.stock || 0) - (p.reserved || 0)),
        0
    );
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

  editProduct(id?: string): void {
    if (!id) return;
    this.router.navigate(['/regali/admin/product', id, 'edit']);
  }

  newProduct(): void {
    this.router.navigate(['/regali/admin/product/new']);
  }

  deleteProduct(id?: string): void {
    if (!id) return;

    const confirmed = window.confirm('Sei sicuro di voler eliminare questo prodotto?');
    if (!confirmed) return;

    this.productService.deleteProduct(id).subscribe({
      next: () => {
        this.products = this.products.filter((p) => p._id !== id);
        this.toast.success?.('Prodotto eliminato con successo.', 'Regali');
      },
      error: () => {
        this.toast.warning('Errore durante l’eliminazione.', 'Regali');
      }
    });
  }
}