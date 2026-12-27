
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RegaliAdvancedService, RegaliUser, GiftProduct, GiftReservation } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({ selector: 'app-regali-user-list-detail', standalone: true, imports: [CommonModule, FormsModule, RouterModule, CurrencyPipe], templateUrl: './regali-user-list-detail.component.html', styleUrls: ['./regali-user-list-detail.component.css'] })
export class RegaliUserListDetailComponent implements OnInit {
  private api = inject(RegaliAdvancedService); private route = inject(ActivatedRoute); private toast = inject(ToastService);
  users = signal<RegaliUser[]>([]); products = signal<GiftProduct[]>([]); reservations = signal<GiftReservation[]>([]); selectedUserId = signal<string>(''); reservationQuantities: Record<string, number> = {};
  me = computed(() => this.users().find((u) => u.isMe)); isAdmin = computed(() => this.me()?.role === 'admin'); selectedUser = computed(() => this.users().find((u) => u._id === this.selectedUserId()));
  ngOnInit(): void { this.route.paramMap.subscribe((params) => { this.selectedUserId.set(params.get('userId') || ''); this.load(); }); }
  load(): void { this.api.users().subscribe({ next: (r) => { this.users.set(r.users || []); this.loadProducts(); this.loadReservations(); }, error: () => this.toast.error('Errore caricamento utenti') }); }
  loadProducts(): void { const id = this.selectedUserId(); if (!id) return; this.api.products(id).subscribe({ next: (r) => this.products.set(r.products || []), error: () => this.toast.error('Errore caricamento prodotti') }); }
  loadReservations(): void { this.api.reservations().subscribe({ next: (r) => this.reservations.set(r.reservations || []), error: () => this.toast.error('Errore caricamento prenotazioni') }); }
  reserveProduct(product: GiftProduct): void { if (!product._id || !this.canReserve(product)) return; this.api.reserveProduct(product._id, this.reserveQty(product)).subscribe({ next: () => { this.loadProducts(); this.loadReservations(); this.toast.success('Prenotazione aggiornata'); }, error: (err) => this.toast.error(err?.error?.error || 'Errore prenotazione') }); }
  buyProduct(product: GiftProduct): void { if (!product._id || !this.canReserve(product)) return; this.api.buyProduct(product._id, { quantity: this.reserveQty(product), amount: product.price || 0, description: `Regalo: ${product.name}` }).subscribe({ next: (r) => { this.loadProducts(); this.loadReservations(); this.toast.success(r.expenseCreated ? 'Acquisto segnato e spesa creata' : 'Acquisto segnato'); }, error: (err) => this.toast.error(err?.error?.error || 'Errore acquisto') }); }
  unreserveProduct(product: GiftProduct): void { if (!product._id || !product.isReservedByMe) return; this.api.unreserveProduct(product._id).subscribe({ next: () => { this.loadProducts(); this.loadReservations(); this.toast.success('Prenotazione rimossa'); }, error: () => this.toast.error('Errore rimozione prenotazione') }); }
  canEditProduct(product: GiftProduct): boolean { const me = this.me()?._id; return !!me && [product.owner, product.createdBy, product.userId].includes(me); }
  canReserve(product: GiftProduct): boolean { return !this.isAdmin() && !this.canEditProduct(product) && this.maxForReservation(product) > 0; }
  maxForReservation(product: GiftProduct): number { return Math.max(0, Number(product.availableQuantity ?? product.quantity ?? 1) + Number(product.myReservedQuantity || 0)); }
  reserveKey(product: GiftProduct): string { return product._id || product.name; }
  setReserveQty(product: GiftProduct, value: number): void { this.reservationQuantities[this.reserveKey(product)] = Number(value || 1); }
  reserveQty(product: GiftProduct): number { return Math.max(1, Math.min(this.maxForReservation(product), Number(this.reservationQuantities[this.reserveKey(product)] || product.myReservedQuantity || 1))); }
  shortName(email?: string): string { return (email || 'utente').split('@')[0]; }
}
