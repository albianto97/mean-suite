import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RegaliProductService } from '../../../core/regali/regali-product.service';
import { RegaliProduct } from '../../../core/regali/regali-models';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-regali-admin-product-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './regali-admin-product-form.component.html',
  styleUrls: ['./regali-admin-product-form.component.css'],
})
export class RegaliAdminProductFormComponent implements OnInit {
  private productService = inject(RegaliProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  product: RegaliProduct = {
    name: '',
    description: '',
    stock: 0,
    reserved: 0,
    link: '',
  };

  editMode = false;
  loading = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.editMode = true;
    this.loading = true;

    this.productService.getProduct(id).subscribe({
      next: (data) => {
        this.product = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toast.warning('Errore nel caricamento del prodotto.', 'Regali');
      }
    });
  }

  get availableCount(): number {
    return Math.max(0, (this.product.stock || 0) - (this.product.reserved || 0));
  }

  goBack(): void {
    this.router.navigate(['/regali/admin']);
  }

  onSubmit(): void {
    if (!this.product.name.trim() || !this.product.description.trim()) {
      this.toast.warning('Compila i campi obbligatori.', 'Regali');
      return;
    }

    if ((this.product.stock || 0) < 0) {
      this.toast.warning('La quantità non può essere negativa.', 'Regali');
      return;
    }

    this.loading = true;

    const request = this.editMode && this.product._id
        ? this.productService.updateProduct(this.product._id, this.product)
        : this.productService.createProduct(this.product);

    request.subscribe({
      next: () => {
        this.loading = false;
        this.toast.success?.(
            this.editMode ? 'Prodotto aggiornato con successo.' : 'Prodotto creato con successo.',
            'Regali'
        );
        this.router.navigate(['/regali/admin']);
      },
      error: () => {
        this.loading = false;
        this.toast.warning('Errore durante il salvataggio.', 'Regali');
      }
    });
  }
}