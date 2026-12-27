
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegaliAdvancedService, RegaliUser, GiftEvent } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-regali-events',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './regali-events.component.html',
  styleUrls: ['./regali-events.component.css']
})
export class RegaliEventsComponent implements OnInit {
  private api = inject(RegaliAdvancedService);
  private toast = inject(ToastService);

  users = signal<RegaliUser[]>([]);
  events = signal<GiftEvent[]>([]);
  draft: GiftEvent = { name: '', date: new Date().toISOString().slice(0, 10), notes: '' };

  me = computed(() => this.users().find((u) => u.isMe));
  isAdmin = computed(() => this.me()?.role === 'admin');

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.users().subscribe({ next: (r) => this.users.set(r.users || []) });
    this.api.events().subscribe({ next: (r) => this.events.set(r.events || []), error: () => this.toast.error('Errore caricamento eventi') });
  }

  createEvent(): void {
    if (this.isAdmin()) return;
    if (!this.draft.name?.trim() || !this.draft.date) return;
    this.api.createEvent(this.draft).subscribe({
      next: () => { this.draft = { name: '', date: new Date().toISOString().slice(0, 10), notes: '' }; this.load(); this.toast.success('Evento creato'); },
      error: (err) => this.toast.error(err?.error?.error || 'Errore creazione evento'),
    });
  }

  deleteEvent(event: GiftEvent): void {
    if (!event._id || !this.canEditEvent(event)) return;
    this.api.deleteEvent(event._id).subscribe({ next: () => { this.load(); this.toast.success('Evento eliminato'); }, error: () => this.toast.error('Errore eliminazione evento') });
  }

  canEditEvent(event: GiftEvent): boolean {
    const me = this.me()?._id;
    return !!me && [event.owner, event.createdBy, event.userId].includes(me);
  }

  ownerName(id?: string): string { return this.shortName(this.users().find((u) => u._id === id)?.email); }
  shortName(email?: string): string { return (email || 'utente').split('@')[0]; }
  daysTo(date: string): string { const days = Math.ceil((+new Date(date) - Date.now()) / 86400000); if (days < 0) return 'passato'; if (days === 0) return 'oggi'; return `${days} giorni`; }
}
