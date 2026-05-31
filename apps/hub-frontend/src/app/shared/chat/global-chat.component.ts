import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatApiService, ChatMessage, ChatTargetType, ChatUser } from './global-chat.service';
import { RealtimeService } from '../realtime/realtime.service';
import { UserStore } from '../../core/auth/user-store.service';

@Component({
  selector: 'app-global-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <button *ngIf="user()" class="chat-fab" type="button" (click)="toggle()" aria-label="Apri chat">
      <span>💬</span>
      <strong *ngIf="unreadCount()">{{ unreadCount() }}</strong>
    </button>

    <section *ngIf="user() && open()" class="chat-panel" aria-label="Chat utenti">
      <header class="chat-header">
        <div>
          <h2>Chat</h2>
          <p>Messaggi temporanei: scadono dopo 1 ora.</p>
        </div>
        <button type="button" (click)="toggle()">×</button>
      </header>

      <div *ngIf="isAdmin()" class="target-bar">
        <label>
          Destinatario
          <select [(ngModel)]="targetType" name="targetType">
            <option value="global">Chat generale</option>
            <option value="broadcast">Messaggio a tutti</option>
            <option value="user">Solo un utente</option>
          </select>
        </label>

        <label *ngIf="targetType === 'user'">
          Utente
          <select [(ngModel)]="recipientId" name="recipientId">
            <option value="">Seleziona...</option>
            <option *ngFor="let u of users()" [value]="u._id">{{ u.email }}</option>
          </select>
        </label>
      </div>

      <div class="chat-list">
        <article *ngFor="let m of messages()" [class.mine]="m.userId === user()?.sub" [class.unread]="!m.read && m.userId !== user()?.sub">
          <div class="meta">
            <strong>{{ m.userId === user()?.sub ? 'Tu' : (m.username || m.email) }}</strong>
            <span *ngIf="m.targetType === 'user'">privato{{ m.recipientEmail ? ' → ' + m.recipientEmail : '' }}</span>
            <span *ngIf="m.targetType === 'broadcast'">a tutti</span>
          </div>
          <p>{{ m.text }}</p>
          <small>{{ m.createdAt | date:'shortTime' }} · scade {{ m.expiresAt | date:'shortTime' }}</small>
        </article>
        <p *ngIf="!messages().length" class="empty">Nessun messaggio recente.</p>
      </div>

      <form (ngSubmit)="send()">
        <input [(ngModel)]="text" name="text" maxlength="1000" placeholder="Scrivi un messaggio..." />
        <button type="submit">Invia</button>
      </form>
    </section>
  `,
  styles: [`
    .chat-fab{position:fixed;right:18px;bottom:18px;z-index:1000;width:58px;height:58px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--accent),var(--accent2));box-shadow:0 18px 45px rgba(0,0,0,.35);color:white;font-size:24px;cursor:pointer;display:grid;place-items:center}.chat-fab strong{position:absolute;top:-6px;right:-6px;min-width:24px;height:24px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;display:grid;place-items:center;border:2px solid #0b1020}.chat-panel{position:fixed;right:18px;bottom:88px;z-index:1000;width:min(420px,calc(100vw - 24px));max-height:min(680px,calc(100vh - 108px));display:flex;flex-direction:column;border:1px solid rgba(255,255,255,.14);border-radius:24px;background:rgba(12,18,36,.96);box-shadow:0 24px 70px rgba(0,0,0,.45);backdrop-filter:blur(16px);overflow:hidden;color:var(--text)}.chat-header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:16px 16px 12px;border-bottom:1px solid rgba(255,255,255,.10)}.chat-header h2{margin:0;font-size:20px}.chat-header p{margin:2px 0 0;color:var(--muted);font-size:12px}.chat-header button{border:0;background:rgba(255,255,255,.08);color:var(--text);border-radius:12px;width:34px;height:34px;font-size:24px;cursor:pointer}.target-bar{display:grid;gap:8px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03)}label{display:grid;gap:5px;color:var(--muted);font-size:12px}select,input{width:100%;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.16);color:var(--text);border-radius:14px;padding:11px 12px;outline:none}.chat-list{padding:12px;overflow:auto;display:flex;flex-direction:column;gap:10px}.chat-list article{border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.04);border-radius:18px;padding:10px 12px}.chat-list article.mine{margin-left:34px;background:rgba(124,92,255,.14)}.chat-list article.unread{border-color:rgba(44,226,162,.40);box-shadow:0 0 0 1px rgba(44,226,162,.12) inset}.meta{display:flex;justify-content:space-between;gap:8px;align-items:center}.meta strong{font-size:13px}.meta span{font-size:11px;color:var(--accent2);border:1px solid rgba(44,226,162,.25);padding:3px 7px;border-radius:999px}.chat-list p{margin:7px 0;color:var(--text);line-height:1.35}.chat-list small,.empty{color:var(--muted);font-size:12px}form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(255,255,255,.10)}form button{border:0;border-radius:14px;background:var(--accent);color:white;font-weight:800;padding:0 14px;cursor:pointer}@media(max-width:640px){.chat-fab{right:14px;bottom:14px}.chat-panel{right:10px;left:10px;bottom:82px;width:auto;max-height:calc(100vh - 98px);border-radius:22px}}
  `]
})
export class GlobalChatComponent implements OnInit {
  private api = inject(ChatApiService);
  private realtime = inject(RealtimeService);
  private userStore = inject(UserStore);

  user = this.userStore.user;
  isAdmin = this.userStore.isAdmin;
  open = signal(false);
  messages = signal<ChatMessage[]>([]);
  users = signal<ChatUser[]>([]);
  unreadCount = computed(() => this.messages().filter(m => !m.read && m.userId !== this.user()?.sub).length);
  text = '';
  targetType: ChatTargetType = 'global';
  recipientId = '';

  ngOnInit() {
    this.api.list().subscribe(r => this.messages.set(r.messages));
    if (this.isAdmin()) this.api.users().subscribe(r => this.users.set(r.users.filter(u => u._id !== this.user()?.sub)));
    this.realtime.on('chat:message', (m: any) => {
      this.messages.update(list => list.some(x => x._id === m._id) ? list : [...list, m as ChatMessage]);
      if (this.open()) this.markReadSoon();
    });
    this.realtime.on('chat:deleted', ({ messageId }) => this.messages.update(list => list.filter(m => m._id !== messageId)));
  }

  toggle() {
    this.open.update(v => !v);
    if (this.open()) this.markReadSoon();
  }

  send() {
    const text = this.text.trim();
    if (!text) return;
    if (this.targetType === 'user' && !this.recipientId) return;
    this.api.send(text, this.targetType, this.recipientId || undefined).subscribe(() => {
      this.text = '';
      if (!this.isAdmin()) this.targetType = 'global';
    });
  }

  private markReadSoon() {
    setTimeout(() => {
      this.api.markRead().subscribe(() => this.messages.update(list => list.map(m => ({ ...m, read: true }))));
    }, 250);
  }
}
