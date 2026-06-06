import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegaliAdvancedService, RegaliUser, GiftEvent, GiftProduct, GiftReservation } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-regali-user-lists',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, CurrencyPipe],
  templateUrl: './regali-user-lists.component.html',
  styleUrls: ['./regali-user-lists.component.css']
})
export class RegaliUserListsComponent implements OnInit {
  private api = inject(RegaliAdvancedService);
  private toast = inject(ToastService);

  users = signal<RegaliUser[]>([]);
  selectedUserId = signal<string>('');
  events = signal<GiftEvent[]>([]);
  products = signal<GiftProduct[]>([]);
  reservations = signal<GiftReservation[]>([]);
  loading = signal(false);

  selectedUser = computed(() => this.users().find((u) => u._id === this.selectedUserId()) || this.users()[0]);
  me = computed(() => this.users().find((u) => u.isMe));
  isAdmin = computed(() => this.me()?.role === 'admin');
  isSelectedMe = computed(() => !!this.me() && this.selectedUserId() === this.me()?._id);

  draftEvent: GiftEvent = { name: '', date: new Date().toISOString().slice(0, 10), notes: '' };
  draftProduct: GiftProduct = { name: '', description: '', url: '', price: 0, quantity: 1, notes: '' };
  reservationQuantities: Record<string, number> = {};

  ngOnInit(): void {
    this.api.users().subscribe({
      next: (r) => {
        this.users.set(r.users || []);
        const me = this.users().find((u) => u.isMe) || this.users()[0];
        if (me) this.selectUser(me);
        this.loadReservations();
      },
      error: () => this.toast.error('Errore caricamento utenti Regali'),
    });
  }

  selectMe(): void { const me = this.me(); if (me) this.selectUser(me); }
  selectUser(user: RegaliUser): void { this.selectedUserId.set(user._id); this.loadUserData(user._id); }

  loadUserData(userId = this.selectedUserId()): void {
    if (!userId) return;
    this.loading.set(true);
    this.api.events(userId).subscribe({ next: (r) => this.events.set(r.events || []), error: () => this.toast.error('Errore caricamento eventi') });
    this.api.products(userId).subscribe({
      next: (r) => { this.products.set(r.products || []); this.loading.set(false); },
      error: () => { this.toast.error('Errore caricamento prodotti'); this.loading.set(false); },
    });
  }

  loadReservations(): void {
    this.api.reservations().subscribe({ next: (r) => this.reservations.set(r.reservations || []), error: () => this.toast.error('Errore caricamento prenotazioni') });
  }

  createEvent(): void {
    if (this.isAdmin()) return;
    if (!this.draftEvent.name?.trim() || !this.draftEvent.date) return;
    this.api.createEvent(this.draftEvent).subscribe({
      next: () => { this.draftEvent = { name: '', date: new Date().toISOString().slice(0, 10), notes: '' }; this.loadUserData(); this.toast.success('Evento creato'); },
      error: (err) => this.toast.error(err?.error?.error || 'Errore creazione evento'),
    });
  }

  deleteEvent(event: GiftEvent): void {
    if (!event._id || !this.canEditEvent(event)) return;
    this.api.deleteEvent(event._id).subscribe({ next: () => { this.loadUserData(); this.toast.success('Evento eliminato'); }, error: () => this.toast.error('Errore eliminazione evento') });
  }

  createProduct(): void {
    if (this.isAdmin()) return;
    if (!this.draftProduct.name?.trim()) return;
    const payload = { ...this.draftProduct, quantity: Math.max(1, Number(this.draftProduct.quantity || 1)) };
    this.api.createProduct(payload).subscribe({
      next: () => { this.draftProduct = { name: '', description: '', url: '', price: 0, quantity: 1, notes: '' }; this.loadUserData(); this.toast.success('Prodotto aggiunto'); },
      error: (err) => this.toast.error(err?.error?.error || 'Errore creazione prodotto'),
    });
  }

  deleteProduct(product: GiftProduct): void {
    if (!product._id || !this.canEditProduct(product)) return;
    this.api.deleteProduct(product._id).subscribe({ next: () => { this.loadUserData(); this.loadReservations(); this.toast.success('Prodotto eliminato'); }, error: () => this.toast.error('Errore eliminazione prodotto') });
  }

  reserveProduct(product: GiftProduct): void {
    if (!product._id || !this.canReserve(product)) return;
    this.api.reserveProduct(product._id, this.reserveQty(product)).subscribe({
      next: () => { this.loadUserData(); this.loadReservations(); this.toast.success('Prenotazione aggiornata'); },
      error: (err) => this.toast.error(err?.error?.error || 'Errore prenotazione'),
    });
  }

  buyProduct(product: GiftProduct): void {
    if (!product._id || !this.canReserve(product)) return;
    this.api.buyProduct(product._id, { quantity: this.reserveQty(product), amount: product.price || 0, description: `Regalo: ${product.name}` }).subscribe({
      next: (r) => { this.loadUserData(); this.loadReservations(); this.toast.success(r.expenseCreated ? 'Acquisto segnato e spesa creata' : 'Acquisto segnato. Spesa non creata perché non hai accesso a Spese'); },
      error: (err) => this.toast.error(err?.error?.error || 'Errore acquisto'),
    });
  }

  unreserveProduct(product: GiftProduct): void {
    if (!product._id || !product.isReservedByMe) return;
    this.api.unreserveProduct(product._id).subscribe({ next: () => { this.loadUserData(); this.loadReservations(); this.toast.success('Prenotazione rimossa'); }, error: () => this.toast.error('Errore rimozione prenotazione') });
  }

  canEditProduct(product: GiftProduct): boolean { const me = this.me()?._id; return !!me && [product.owner, product.createdBy, product.userId].includes(me); }
  canEditEvent(event: GiftEvent): boolean { const me = this.me()?._id; return !!me && [event.owner, event.createdBy, event.userId].includes(me); }
  canReserve(product: GiftProduct): boolean { return !this.isAdmin() && !this.canEditProduct(product) && this.maxForReservation(product) > 0; }
  maxForReservation(product: GiftProduct): number { return Math.max(0, Number(product.availableQuantity ?? product.quantity ?? 1) + Number(product.myReservedQuantity || 0)); }
  reserveKey(product: GiftProduct): string { return product._id || product.name; }
  setReserveQty(product: GiftProduct, value: number): void { this.reservationQuantities[this.reserveKey(product)] = Number(value || 1); }
  reserveQty(product: GiftProduct): number { return Math.max(1, Math.min(this.maxForReservation(product), Number(this.reservationQuantities[this.reserveKey(product)] || product.myReservedQuantity || 1))); }
  shortName(email?: string): string { return (email || '').split('@')[0] || 'utente'; }
  ownerName(id?: string): string { return this.users().find((u) => u._id === id)?.email || 'utente'; }
}
