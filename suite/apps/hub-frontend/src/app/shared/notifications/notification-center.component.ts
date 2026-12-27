import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotificationsApiService, AppNotification } from './notifications-api.service';
import { RealtimeService } from '../realtime/realtime.service';
import { UserStore } from '../../core/auth/user-store.service';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notification-center.component.html',
  styleUrls: ['./notification-center.component.css']})
export class NotificationCenterComponent implements OnInit {
  private api = inject(NotificationsApiService);
  private destroy = inject(DestroyRef);
  private realtime = inject(RealtimeService);
  private userStore = inject(UserStore);

  user = this.userStore.user;
  isAdmin = this.userStore.isAdmin;
  open = signal(false);
  notifications = signal<AppNotification[]>([]);
  unreadCount = computed(() => this.notifications().filter(n => !n.read).length);
  broadcastTitle = 'Comunicazione';
  broadcastMessage = '';

  ngOnInit() {
    this.api.list().subscribe(r => this.notifications.set(r.notifications));
    this.destroy.onDestroy(this.realtime.on('notification:new', n => this.notifications.update(list => [n as AppNotification, ...list])));
  }

  toggle() {
    this.open.update(v => !v);
    if (this.open()) this.markAllRead();
  }

  markAllRead() {
    this.api.markAllRead().subscribe(() => this.notifications.update(list => list.map(n => ({ ...n, read: true }))));
  }

  deleteNotification(id: string) {
    this.api.delete(id).subscribe(() => this.notifications.update(list => list.filter(n => n._id !== id)));
  }

  sendBroadcast() {
    const message = this.broadcastMessage.trim();
    if (!message) return;
    this.api.broadcast(this.broadcastTitle.trim() || 'Comunicazione', message).subscribe(() => {
      this.broadcastTitle = 'Comunicazione';
      this.broadcastMessage = '';
    });
  }
}
