
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RegaliAdvancedService, GiftReservation, RegaliUser } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({ selector: 'app-regali-reservation-cart', standalone: true, imports: [CommonModule], templateUrl: './regali-reservation-cart.component.html', styleUrls: ['./regali-reservation-cart.component.css'] })
export class RegaliReservationCartComponent implements OnInit {
  private api = inject(RegaliAdvancedService); private toast = inject(ToastService);
  reservations = signal<GiftReservation[]>([]); users = signal<RegaliUser[]>([]);
  ngOnInit(): void { this.load(); }
  load(): void { this.api.users().subscribe({ next: (r) => this.users.set(r.users || []) }); this.api.reservations().subscribe({ next: (r) => this.reservations.set(r.reservations || []), error: () => this.toast.error('Errore caricamento prenotazioni') }); }
  ownerName(id?: string): string { return (this.users().find((u) => u._id === id)?.email || 'utente').split('@')[0]; }
}
