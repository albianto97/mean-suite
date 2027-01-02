import {single} from '../../../launch';
import {Voice,Drafts} from '../../../voice';
import {parseItalian,groceries} from '../../../italian';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FrigoLocation, FrigoService, FrigoProduct } from '../../../core/frigo/frigo.service';
import {
  FrigoShoppingFilter,
  FrigoSort,
  FrigoStatusFilter,
  FrigoStore,
} from '../../../core/frigo/frigo.store';
import { ToastService } from '../../../ui/toast/toast.service';
import { AuthService } from '../../../core/auth/auth.service';

type FrigoForm = {
  name: string;
  description: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  category: string;
  location: FrigoLocation;
  expiryDate: string;
  notes: string;
  inShoppingList: boolean;
};

@Component({
  selector: 'app-frigo-home',
  standalone: true,
  imports:[Voice,CommonModule, FormsModule],
  templateUrl: './frigo-home.component.html',
  styleUrls: ['./frigo-home.component.css'],
})
export class FrigoHomeComponent implements OnInit {
 food(name:string){
 const labels=[['latte|yogurt','🥛'],['mozzarella|formagg|parmig|ricotta','🧀'],['uova|uovo','🥚'],['pane|pizza','🥖'],['salmon|tonno|pesc[e]|merluzzo','🐟'],['pollo|carne|prosciutto|salame','🍖'],['pomodor|insalata|zucchin|carot','🥗'],['mel[ae]|frutt|banan|aranc','🍎'],['pasta|riso','🍝']];
 return labels.find(([pattern])=>new RegExp(pattern,'i').test(name))?.[1]||'🛒'
 }
  drafts=inject(Drafts);
  single=single;
  dictate(text:string){
    const p=parseItalian(text),food=groceries(p.text);
    if(food.length!==1){this.form.notes=text;this.form.name='';return}
    const item=food[0];this.form.name=item.name;this.form.quantity=item.qty;
    this.form.expiryDate=p.dated?p.date:'';
    this.form.unit=item.type;this.form.notes=text;
  }

  private frigo = inject(FrigoService);
  private store = inject(FrigoStore);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  products = this.store.filteredProducts;
  loaded = this.store.loaded;
  categories = this.store.categories;
  lowStockItems = this.store.lowStockItems;

  search = this.store.search;
  selectedCategory = this.store.category;
  selectedStatus = this.store.status;
  selectedShopping = this.store.shopping;
  selectedLocation = this.store.location;
  selectedSort = this.store.sort;

  editingId = signal<string | null>(null);
  isEditing = computed(() => !!this.editingId());

  showFormModal = signal(false);
  form: FrigoForm = this.emptyForm();
  shareDrafts: Record<string, { email: string; role: 'viewer' | 'editor' }> = {};
  currentUser = this.auth.user;

  ngOnInit() {
    const text=this.drafts.take('frigo');
    if(text!==undefined){this.openCreateModal();if(text)this.dictate(text)}
    if (!this.loaded()) {
      this.load();
    }
  }

  emptyForm(): FrigoForm {
    return {
      name: '',
      description: '',
      quantity: 1,
      minQuantity: 0,
      unit: 'pz',
      category: '',
      location: 'frigo',
      expiryDate: '',
      notes: '',
      inShoppingList: false,
    };
  }

  resetForm() {
    this.form = this.emptyForm();
  }

  load() {
    this.frigo.getProducts().subscribe({
      next: (res) => {
        this.store.setProducts(res.products);
      },
      error: () => {
        this.toast.error('Errore caricamento prodotti', 'Frigo');
      },
    });
  }

  openCreateModal() {
    this.resetForm();
    this.editingId.set(null);
    this.showFormModal.set(true);
  }

  closeFormModal() {
    this.showFormModal.set(false);
    this.resetForm();
    this.editingId.set(null);
  }

  startEdit(p: FrigoProduct) {
    this.editingId.set(p._id);

    this.form = {
      name: p.name ?? '',
      description: p.description ?? '',
      quantity: p.quantity ?? 1,
      minQuantity: p.minQuantity ?? 0,
      unit: p.unit ?? 'pz',
      category: p.category ?? '',
      location: p.location ?? 'frigo',
      expiryDate: this.toInputDate(p.expiryDate),
      notes: p.notes ?? '',
      inShoppingList: p.inShoppingList,
    };

    this.showFormModal.set(true);
  }

  cancelEdit() {
    this.closeFormModal();
  }

  shareDraft(product: FrigoProduct) {
    if (!this.shareDrafts[product._id]) {
      this.shareDrafts[product._id] = { email: '', role: 'viewer' };
    }
    return this.shareDrafts[product._id];
  }

  canManageSharing(product: FrigoProduct) {
    const me = this.currentUser();
    return !!me && (me.role === 'admin' || product.owner === me.sub || product.createdBy === me.sub);
  }

  setShareEmail(product: FrigoProduct, email: string) {
    this.shareDraft(product).email = email;
  }

  setShareRole(product: FrigoProduct, role: string) {
    this.shareDraft(product).role = role === 'editor' ? 'editor' : 'viewer';
  }

  share(product: FrigoProduct) {
    const draft = this.shareDraft(product);
    if (!draft.email.trim()) {
      this.toast.warning('Inserisci una email da condividere', 'Frigo');
      return;
    }

    this.frigo.shareProduct(product._id, draft.email.trim(), draft.role).subscribe({
      next: (res) => {
        for (const updated of (res.products || (res.product ? [res.product] : []))) this.store.upsertProduct(updated);
        this.shareDrafts[product._id] = { email: '', role: 'viewer' };
        this.toast.success('Frigo e lista spesa condivisi', 'Frigo');
      },
      error: () => {
        this.toast.error('Errore durante la condivisione', 'Frigo');
      },
    });
  }

  unshare(product: FrigoProduct, userId: string) {
    this.frigo.unshareProduct(product._id, userId).subscribe({
      next: (res) => {
        for (const updated of (res.products || (res.product ? [res.product] : []))) this.store.upsertProduct(updated);
        this.toast.info('Condivisione frigo rimossa', 'Frigo');
      },
      error: () => {
        this.toast.error('Errore durante la rimozione della condivisione', 'Frigo');
      },
    });
  }

  submit() {
    if (!this.form.name || !this.form.expiryDate) {
      this.toast.warning('Nome e data di scadenza sono obbligatori', 'Frigo');
      return;
    }

    const editingId = this.editingId();

    if (editingId) {
      this.frigo.updateProduct(editingId, this.form).subscribe({
        next: (res) => {
          this.store.upsertProduct(res.product);
          this.toast.success(`Prodotto aggiornato: ${res.product.name}`, 'Frigo');
          this.closeFormModal();
        },
        error: () => {
          this.toast.error('Errore durante l’aggiornamento', 'Frigo');
        },
      });
      return;
    }

    this.frigo.createProduct(this.form).subscribe({
      next: (res) => {
        this.store.upsertProduct(res.product);
        this.toast.success(`Prodotto aggiunto: ${res.product.name}`, 'Frigo');
        this.closeFormModal();
      },
      error: () => {
        this.toast.error('Errore durante il salvataggio', 'Frigo');
      },
    });
  }

  toggleShopping(product: FrigoProduct) {
    this.frigo.toggleShopping(product._id).subscribe({
      next: (res) => {
        this.store.upsertProduct(res.product);
        this.toast.info(
            res.product.inShoppingList
                ? `Aggiunto alla lista della spesa: ${res.product.name}`
                : `Rimosso dalla lista della spesa: ${res.product.name}`,
            'Frigo'
        );
      },
      error: () => {
        this.toast.error('Errore aggiornamento lista spesa', 'Frigo');
      },
    });
  }

  remove(product: FrigoProduct) {
    this.frigo.deleteProduct(product._id).subscribe({
      next: () => {
        this.store.removeProduct(product._id);

        if (this.editingId() === product._id) {
          this.cancelEdit();
        }

        this.toast.warning(`Prodotto eliminato: ${product.name}`, 'Frigo');
      },
      error: () => {
        this.toast.error('Errore eliminazione prodotto', 'Frigo');
      },
    });
  }

  setSearch(value: string) {
    this.store.setSearch(value);
  }

  setCategory(value: string) {
    this.store.setCategory(value);
  }

  setStatus(value: string) {
    this.store.setStatus(value as FrigoStatusFilter);
  }

  setShopping(value: string) {
    this.store.setShopping(value as FrigoShoppingFilter);
  }

  setLocation(value: string) {
    this.store.setLocation(value as 'all' | FrigoLocation);
  }

  setSort(value: string) {
    this.store.setSort(value as FrigoSort);
  }

  resetFilters() {
    this.store.resetFilters();
  }

  getExpiryLabel(product: FrigoProduct) {
    if (product.status === 'expired') {
      return `Scaduto da ${Math.abs(product.daysToExpiry)} giorni`;
    }

    if (product.daysToExpiry === 0) {
      return 'Scade oggi';
    }

    if (product.daysToExpiry === 1) {
      return 'Scade domani';
    }

    return `Scade tra ${product.daysToExpiry} giorni`;
  }

  private toInputDate(date: string) {
    const d = new Date(date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
}