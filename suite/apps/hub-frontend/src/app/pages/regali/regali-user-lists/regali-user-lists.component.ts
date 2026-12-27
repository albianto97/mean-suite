
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { RegaliAdvancedService, RegaliUser } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({ selector: 'app-regali-user-lists', standalone: true, imports: [CommonModule, RouterModule], templateUrl: './regali-user-lists.component.html', styleUrls: ['./regali-user-lists.component.css'] })
export class RegaliUserListsComponent implements OnInit {
  private api = inject(RegaliAdvancedService); private toast = inject(ToastService);
  users = signal<RegaliUser[]>([]); counts = signal<Record<string, number>>({});
  me = computed(() => this.users().find((u) => u.isMe)); isAdmin = computed(() => this.me()?.role === 'admin');
  visibleUsers = computed(() => this.users().filter((u) => u.role !== 'admin' && (this.isAdmin() || !u.isMe))); 
  ngOnInit(): void { this.load(); }
  load(): void {
    this.api.users().subscribe({
      next: (r) => { this.users.set(r.users || []); this.loadCounts(); },
      error: () => this.toast.error('Errore caricamento utenti Regali')
    });
  }
  loadCounts(): void {
    const calls = this.visibleUsers().map((u) => this.api.products(u._id).pipe(catchError(() => of({ products: [], ownerId: u._id }))));
    if (!calls.length) { this.counts.set({}); return; }
    forkJoin(calls).subscribe((rows) => {
      const next: Record<string, number> = {};
      rows.forEach((row, i) => next[this.visibleUsers()[i]._id] = row.products?.length || 0);
      this.counts.set(next);
    });
  }
  shortName(email?: string): string { return (email || 'utente').split('@')[0]; }
}
