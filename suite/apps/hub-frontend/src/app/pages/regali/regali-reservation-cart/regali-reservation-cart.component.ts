
import {Drafts} from '../../../voice';
import {UserStore} from '../../../core/auth/user-store.service';
import {single} from '../../../launch';
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RegaliAdvancedService, GiftReservation, RegaliUser } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({ selector: 'app-regali-reservation-cart', standalone: true, imports: [CommonModule], templateUrl: './regali-reservation-cart.component.html', styleUrls: ['./regali-reservation-cart.component.css'] })
export class RegaliReservationCartComponent implements OnInit {
  drafts=inject(Drafts);user=inject(UserStore).user;single=single;
  gift(r:GiftReservation){this.drafts.open('spese',JSON.stringify({amount:Number(((r.product?.price||0)*r.quantity).toFixed(2)),name:'Regalo '+r.product?.name}),'',r._id?['regali:'+r._id]:undefined)}
  private api = inject(RegaliAdvancedService); private toast = inject(ToastService);
  reservations = signal<GiftReservation[]>([]); users = signal<RegaliUser[]>([]);
  ngOnInit(): void { this.load(); }
  load(): void { this.api.users().subscribe({ next: (r) => this.users.set(r.users || []) }); this.api.reservations().subscribe({ next: (r) => this.reservations.set(r.reservations || []), error: () => this.toast.error('Errore caricamento prenotazioni') }); }
  ownerName(id?: string): string { return (this.users().find((u) => u._id === id)?.email || 'utente').split('@')[0]; }
}
