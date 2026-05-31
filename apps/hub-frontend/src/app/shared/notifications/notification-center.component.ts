import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationsApiService, AppNotification } from './notifications-api.service';
import { RealtimeService } from '../realtime/realtime.service';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="notifications">
      <header><h2>Notifiche</h2><button (click)="markAllRead()">Segna lette</button></header>
      <article *ngFor="let n of notifications()" [class.unread]="!n.read">
        <strong>{{ n.title }}</strong>
        <p>{{ n.message }}</p>
        <small>{{ n.createdAt | date:'short' }}</small>
      </article>
    </section>
  `,
  styles: [`.notifications{max-width:760px;margin:24px auto}.notifications article{padding:14px;border-radius:16px;border:1px solid rgba(255,255,255,.12);margin-bottom:10px}.unread{background:rgba(255,255,255,.08)}header{display:flex;justify-content:space-between;align-items:center}`]
})
export class NotificationCenterComponent implements OnInit {
  private api = inject(NotificationsApiService);
  private realtime = inject(RealtimeService);
  notifications = signal<AppNotification[]>([]);

  ngOnInit() {
    this.api.list().subscribe(r => this.notifications.set(r.notifications));
    this.realtime.on('notification:new', n => this.notifications.update(list => [n as AppNotification, ...list]));
  }

  markAllRead() {
    this.api.markAllRead().subscribe(() => this.notifications.update(list => list.map(n => ({ ...n, read: true }))));
  }
}
