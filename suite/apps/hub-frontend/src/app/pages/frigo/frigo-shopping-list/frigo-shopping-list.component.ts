import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FrigoService } from '../../../core/frigo/frigo.service';
import { FrigoStore } from '../../../core/frigo/frigo.store';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-frigo-shopping-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './frigo-shopping-list.component.html',
  styleUrls: ['./frigo-shopping-list.component.css'],
})

export class FrigoShoppingListComponent {
  copied="";
  async copyList(){
    const text=this.shoppingList().map(p=>{const qty=Math.max(0,p.minQuantity-p.quantity);return "• "+p.name+(qty?" · "+Number(qty.toFixed(3))+" "+p.unit:"")}).join("\n");
    try{await navigator.clipboard.writeText(text);this.copied="Lista copiata";setTimeout(()=>this.copied="",2200)}catch{window.prompt("Copia la lista",text)}
  }
  private frigo = inject(FrigoService);
  private store = inject(FrigoStore);
  private toast = inject(ToastService);

  loaded = this.store.loaded;
  search = signal('');

  shoppingList = computed(() => {
    const query = this.search().trim().toLowerCase();
    const items = this.store.shoppingListItems();

    if (!query) return items;

    return items.filter((p) =>
        [p.name, p.description, p.category, p.notes]
            .join(' ')
            .toLowerCase()
            .includes(query)
    );
  });

  ngOnInit() {
    if (!this.loaded()) {
      this.load();
    }
  }

  load() {
    this.frigo.getProducts().subscribe({
      next: (res) => {
        this.store.setProducts(res.products);
      },
      error: () => {
        this.toast.error('Errore caricamento lista della spesa', 'Frigo');
      },
    });
  }

  removeFromShopping(productId: string, productName: string) {
    this.frigo.toggleShopping(productId).subscribe({
      next: () => {
        this.toast.info(`Rimosso dalla lista della spesa: ${productName}`, 'Frigo');
      },
      error: () => {
        this.toast.error('Errore aggiornamento lista della spesa', 'Frigo');
      },
    });
  }
}
