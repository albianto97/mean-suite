import {attachPicture} from '../../../thumbnail';
import {Voice,Drafts} from '../../../voice';
import {parseItalian,groceries} from '../../../italian';

import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegaliAdvancedService, RegaliUser, GiftProduct } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({ selector: 'app-regali-my-list', standalone: true, imports:[Voice,CommonModule, FormsModule, CurrencyPipe], templateUrl: './regali-my-list.component.html', styleUrls: ['./regali-my-list.component.css'] })
export class RegaliMyListComponent implements OnInit {
  attachPicture=attachPicture;
 dictate(text:string){const p=parseItalian(text);this.draftProduct={...this.draftProduct,name:p.text||text,price:p.amount||0,description:text}}

  private api = inject(RegaliAdvancedService); private toast = inject(ToastService);
  users = signal<RegaliUser[]>([]); products = signal<GiftProduct[]>([]);
  me = computed(() => this.users().find((u) => u.isMe)); isAdmin = computed(() => this.me()?.role === 'admin');
  draftProduct: GiftProduct = { name: '', description: '', url: '', price: 0, quantity: 1, notes: '' };
  ngOnInit(): void { this.load(); }
  load(): void { this.api.users().subscribe({ next: (r) => { this.users.set(r.users || []); const me = this.me(); if (me) this.loadProducts(me._id); } }); }
  loadProducts(userId: string): void { this.api.products(userId).subscribe({ next: (r) => this.products.set(r.products || []), error: () => this.toast.error('Errore caricamento prodotti') }); }
  createProduct(): void { if (this.isAdmin() || !this.draftProduct.name?.trim()) return; const payload = { ...this.draftProduct, quantity: Math.max(1, Number(this.draftProduct.quantity || 1)) }; this.api.createProduct(payload).subscribe({ next: () => { this.draftProduct = { name: '', description: '', url: '', price: 0, quantity: 1, notes: '' }; const me = this.me(); if (me) this.loadProducts(me._id); this.toast.success('Prodotto aggiunto'); }, error: (err) => this.toast.error(err?.error?.error || 'Errore creazione prodotto') }); }
  deleteProduct(product: GiftProduct): void { if (!product._id) return; this.api.deleteProduct(product._id).subscribe({ next: () => { const me = this.me(); if (me) this.loadProducts(me._id); this.toast.success('Prodotto eliminato'); }, error: () => this.toast.error('Errore eliminazione prodotto') }); }
}
