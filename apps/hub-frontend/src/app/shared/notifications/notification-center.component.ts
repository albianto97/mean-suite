import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotificationsApiService, AppNotification } from './notifications-api.service';
import { RealtimeService } from '../realtime/realtime.service';
import { UserStore } from '../../core/auth/user-store.service';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <button *ngIf="user()" class="notify-fab" type="button" (click)="toggle()" aria-label="Apri notifiche">
      <span>🔔</span>
      <strong *ngIf="unreadCount()">{{ unreadCount() }}</strong>
    </button>

    <section *ngIf="user() && open()" class="notify-panel" aria-label="Notifiche">
      <header>
        <div>
          <h2>Notifiche</h2>
          <p>Avvisi di sistema, richieste accesso, messaggi e comunicazioni admin.</p>
        </div>
        <button class="close" type="button" (click)="toggle()" aria-label="Chiudi notifiche">×</button>
      </header>

      <form *ngIf="isAdmin()" class="broadcast" (ngSubmit)="sendBroadcast()">
        <strong>Notifica a tutti</strong>
        <input [(ngModel)]="broadcastTitle" name="broadcastTitle" maxlength="120" placeholder="Titolo" />
        <textarea [(ngModel)]="broadcastMessage" name="broadcastMessage" maxlength="1000" rows="3" placeholder="Messaggio per tutti gli utenti..."></textarea>
        <button type="submit">Invia notifica</button>
      </form>

      <div class="actions">
        <button type="button" (click)="markAllRead()">Segna tutte lette</button>
      </div>

      <div class="list">
        <article *ngFor="let n of notifications()" [class.unread]="!n.read">
          <button class="delete" type="button" (click)="deleteNotification(n._id)" aria-label="Elimina notifica">×</button>
          <strong>{{ n.title }}</strong>
          <p>{{ n.message }}</p>
          <small>{{ n.createdAt | date:'short' }}</small>
        </article>
        <p *ngIf="!notifications().length" class="empty">Nessuna notifica.</p>
      </div>
    </section>
  `,
  styles: [`
    .notify-fab {
      position: fixed;
      right: 88px;
      bottom: 18px;
      z-index: 1001;
      width: 58px;
      height: 58px;
      border-radius: 999px;
      background: rgba(12, 18, 36, .94);
      border: 1px solid rgba(255, 255, 255, .14);
      box-shadow: 0 14px 40px rgba(0, 0, 0, .28);
      color: white;
      font-size: 21px;
      cursor: pointer;
      display: grid;
      place-items: center;
      backdrop-filter: blur(14px)
    }

    .notify-fab strong {
      position: absolute;
      top: -7px;
      right: -7px;
      min-width: 23px;
      height: 23px;
      border-radius: 999px;
      background: #ef4444;
      color: #fff;
      font-size: 12px;
      display: grid;
      place-items: center;
      border: 2px solid #0b1020
    }

    .notify-panel {
      position: fixed;
      right: 18px;
      bottom: 88px;
      z-index: 1001;
      width: min(420px, calc(100vw - 24px));
      max-height: min(700px, calc(100vh - 108px));
      display: flex;
      flex-direction: column;
      border: 1px solid rgba(255, 255, 255, .14);
      border-radius: 24px;
      background: rgba(12, 18, 36, .96);
      box-shadow: 0 24px 70px rgba(0, 0, 0, .45);
      backdrop-filter: blur(16px);
      overflow: hidden;
      color: var(--text)
    }

    header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, .10)
    }

    h2 {
      margin: 0;
      font-size: 20px
    }

    p {
      margin: 6px 0;
      color: var(--muted);
      line-height: 1.35
    }

    header p {
      font-size: 12px;
      margin: 2px 0 0
    }

    .close {
      border: 0;
      background: rgba(255, 255, 255, .08);
      color: var(--text);
      border-radius: 12px;
      width: 34px;
      height: 34px;
      font-size: 24px;
      cursor: pointer
    }

    .broadcast {
      display: grid;
      gap: 8px;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, .08);
      background: rgba(255, 255, 255, .03)
    }

    input, textarea {
      width: 100%;
      border: 1px solid rgba(255, 255, 255, .14);
      background: rgba(0, 0, 0, .16);
      color: var(--text);
      border-radius: 14px;
      padding: 11px 12px;
      outline: none;
      resize: vertical
    }

    .broadcast button, .actions button {
      border: 0;
      border-radius: 14px;
      background: var(--accent);
      color: white;
      font-weight: 800;
      padding: 10px 12px;
      cursor: pointer
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      padding: 10px 14px;
      border-bottom: 1px solid rgba(255, 255, 255, .08)
    }

    .actions button {
      background: rgba(255, 255, 255, .08);
      color: var(--text)
    }

    .list {
      padding: 12px;
      overflow: auto;
      display: grid;
      gap: 10px
    }

    .list article {
      position: relative;
      border: 1px solid rgba(255, 255, 255, .10);
      background: rgba(255, 255, 255, .04);
      border-radius: 18px;
      padding: 12px 44px 12px 12px
    }

    .list article.unread {
      border-color: rgba(44, 226, 162, .40);
      box-shadow: 0 0 0 1px rgba(44, 226, 162, .12) inset
    }

    .delete {
      position: absolute;
      top: 10px;
      right: 10px;
      border: 0;
      width: 26px;
      height: 26px;
      border-radius: 999px;
      background: rgba(255, 255, 255, .08);
      color: var(--text);
      font-size: 18px;
      line-height: 1;
      cursor: pointer
    }

    .list strong {
      display: block;
      font-size: 14px
    }

    .list small, .empty {
      color: var(--muted);
      font-size: 12px
    }

    @media (max-width: 640px) {
      .notify-fab {
        right: 86px;
        bottom: 14px
      }

      .notify-panel {
        right: 10px;
        left: 10px;
        bottom: 82px;
        width: auto;
        max-height: calc(100vh - 98px);
        border-radius: 22px
      }
    }
  `]
})
export class NotificationCenterComponent implements OnInit {
  private api = inject(NotificationsApiService);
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
    this.realtime.on('notification:new', n => this.notifications.update(list => [n as AppNotification, ...list]));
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
