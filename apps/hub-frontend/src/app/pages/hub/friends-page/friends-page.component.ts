import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FriendsApiService, FriendRow } from '../../../core/friends/friends-api.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({ selector: 'app-friends-page', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './friends-page.component.html', styleUrls: ['./friends-page.component.css'] })
export class FriendsPageComponent {
  private api = inject(FriendsApiService);
  private toast = inject(ToastService);
  friends = signal<FriendRow[]>([]);
  email = '';
  ngOnInit() { this.load(); }
  load() { this.api.list().subscribe(r => this.friends.set(r.friends || [])); }
  request() {
    if (!this.email.trim()) return;
    this.api.request(this.email).subscribe({ next: () => { this.email = ''; this.toast.success('Richiesta inviata'); this.load(); }, error: e => this.toast.error(e?.error?.error || 'Errore') });
  }
  accept(f: FriendRow) { this.api.accept(f._id).subscribe(() => this.load()); }
  reject(f: FriendRow) { this.api.reject(f._id).subscribe(() => this.load()); }
  remove(f: FriendRow) { this.api.remove(f._id).subscribe(() => this.load()); }
}
