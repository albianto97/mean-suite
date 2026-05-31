import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatApiService, ChatMessage, ChatUser } from './global-chat.service';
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
          <p>Generale o privata tra due utenti. I messaggi scadono dopo 1 ora.</p>
        </div>
        <button type="button" (click)="toggle()" aria-label="Chiudi chat">×</button>
      </header>

      <div class="tabs">
        <button type="button" [class.active]="mode() === 'global'" (click)="setGlobal()">Generale</button>
        <button type="button" [class.active]="mode() === 'private'" (click)="setPrivate()">Utente</button>
      </div>

      <div class="target-bar" *ngIf="mode() === 'private'">
        <label>
          Conversazione con
          <select [(ngModel)]="recipientId" name="recipientId" (ngModelChange)="loadPrivate($event)">
            <option value="">Seleziona utente...</option>
            <option *ngFor="let u of otherUsers()" [value]="u._id">
              {{ u.email }}{{ u.role === 'admin' ? ' · admin' : '' }}
            </option>
          </select>
        </label>
      </div>

      <div class="chat-list">
        <article *ngFor="let m of messages()" [class.mine]="m.userId === user()?.sub" [class.unread]="!m.read && m.userId !== user()?.sub">
          <div class="meta">
            <strong>{{ m.userId === user()?.sub ? 'Tu' : (m.username || m.email) }}</strong>
            <span *ngIf="m.targetType === 'user'">privato</span>
            <span *ngIf="m.targetType === 'broadcast'">a tutti</span>
          </div>
          <p>{{ m.text }}</p>
          <small>{{ m.createdAt | date:'shortTime' }} · scade {{ m.expiresAt | date:'shortTime' }}</small>
        </article>

        <p *ngIf="mode() === 'private' && !recipientId" class="empty">Seleziona un utente per caricare solo i messaggi tra voi due.</p>
        <p *ngIf="(mode() === 'global' || recipientId) && !messages().length" class="empty">Nessun messaggio recente.</p>
      </div>

      <form (ngSubmit)="send()" *ngIf="mode() === 'global' || recipientId">
        <input [(ngModel)]="text" name="text" maxlength="1000" [placeholder]="mode() === 'global' ? 'Scrivi nella chat generale...' : 'Scrivi un messaggio privato...'" />
        <button type="submit">Invia</button>
      </form>
    </section>
  `,
  styles: [`
    .chat-fab{position:fixed;right:18px;bottom:18px;z-index:1000;width:58px;height:58px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--accent),var(--accent2));box-shadow:0 18px 45px rgba(0,0,0,.35);color:white;font-size:24px;cursor:pointer;display:grid;place-items:center}.chat-fab strong{position:absolute;top:-6px;right:-6px;min-width:24px;height:24px;border-radius:999px;background:#ef4444;color:#fff;font-size:12px;display:grid;place-items:center;border:2px solid #0b1020}.chat-panel{position:fixed;right:18px;bottom:88px;z-index:1000;width:min(430px,calc(100vw - 24px));max-height:min(700px,calc(100vh - 108px));display:flex;flex-direction:column;border:1px solid rgba(255,255,255,.14);border-radius:24px;background:rgba(12,18,36,.96);box-shadow:0 24px 70px rgba(0,0,0,.45);backdrop-filter:blur(16px);overflow:hidden;color:var(--text)}.chat-header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:16px 16px 12px;border-bottom:1px solid rgba(255,255,255,.10)}.chat-header h2{margin:0;font-size:20px}.chat-header p{margin:2px 0 0;color:var(--muted);font-size:12px}.chat-header button{border:0;background:rgba(255,255,255,.08);color:var(--text);border-radius:12px;width:34px;height:34px;font-size:24px;cursor:pointer}.tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08)}.tabs button{border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(255,255,255,.04);color:var(--muted);font-weight:800;padding:10px;cursor:pointer}.tabs button.active{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border-color:transparent}.target-bar{display:grid;gap:8px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03)}label{display:grid;gap:5px;color:var(--muted);font-size:12px}select,input{width:100%;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.16);color:var(--text);border-radius:14px;padding:11px 12px;outline:none}.chat-list{padding:12px;overflow:auto;display:flex;flex-direction:column;gap:10px}.chat-list article{border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.04);border-radius:18px;padding:10px 12px}.chat-list article.mine{margin-left:34px;background:rgba(124,92,255,.14)}.chat-list article.unread{border-color:rgba(44,226,162,.40);box-shadow:0 0 0 1px rgba(44,226,162,.12) inset}.meta{display:flex;justify-content:space-between;gap:8px;align-items:center}.meta strong{font-size:13px}.meta span{font-size:11px;color:var(--accent2);border:1px solid rgba(44,226,162,.25);padding:3px 7px;border-radius:999px}.chat-list p{margin:7px 0;color:var(--text);line-height:1.35}.chat-list small,.empty{color:var(--muted);font-size:12px}form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(255,255,255,.10)}form button{border:0;border-radius:14px;background:var(--accent);color:white;font-weight:800;padding:0 14px;cursor:pointer}@media(max-width:640px){.chat-fab{right:14px;bottom:14px}.chat-panel{right:10px;left:10px;bottom:82px;width:auto;max-height:calc(100vh - 98px);border-radius:22px}.chat-list article.mine{margin-left:18px}}
  `]
})
export class GlobalChatComponent implements OnInit {
  private api = inject(ChatApiService);
  private realtime = inject(RealtimeService);
  private userStore = inject(UserStore);

  user = this.userStore.user;
  open = signal(false);
  mode = signal<'global' | 'private'>('global');
  messages = signal<ChatMessage[]>([]);
  allMessages = signal<ChatMessage[]>([]);
  users = signal<ChatUser[]>([]);
  otherUsers = computed(() => this.users().filter(u => u._id !== this.user()?.sub));
  unreadCount = computed(() => this.allMessages().filter(m => !m.read && m.userId !== this.user()?.sub).length);
  text = '';
  recipientId = '';

  ngOnInit() {
    this.api.users().subscribe(r => this.users.set(r.users));
    this.api.list('all').subscribe(r => this.allMessages.set(r.messages));
    this.loadGlobal();

    this.realtime.on('chat:message', (m: any) => {
      const msg = m as ChatMessage;
      this.allMessages.update(list => this.upsert(list, msg));
      if (this.matchesActiveConversation(msg)) {
        this.messages.update(list => this.upsert(list, msg));
        if (this.open()) this.markReadSoon();
      }
    });

    this.realtime.on('chat:deleted', ({ messageId }) => {
      this.allMessages.update(list => list.filter(m => m._id !== messageId));
      this.messages.update(list => list.filter(m => m._id !== messageId));
    });
  }

  toggle() {
    this.open.update(v => !v);
    if (this.open()) this.markReadSoon();
  }

  setGlobal() {
    this.mode.set('global');
    this.recipientId = '';
    this.loadGlobal();
  }

  setPrivate() {
    this.mode.set('private');
    this.messages.set([]);
    if (this.recipientId) this.loadPrivate(this.recipientId);
  }

  loadGlobal() {
    this.api.list('global').subscribe(r => {
      this.messages.set(r.messages);
      this.mergeAll(r.messages);
      this.markReadSoon();
    });
  }

  loadPrivate(userId: string) {
    this.recipientId = userId;
    if (!userId) {
      this.messages.set([]);
      return;
    }
    this.api.list('private', userId).subscribe(r => {
      this.messages.set(r.messages);
      this.mergeAll(r.messages);
      this.markReadSoon();
    });
  }

  send() {
    const text = this.text.trim();
    if (!text) return;
    if (this.mode() === 'private' && !this.recipientId) return;
    this.api.send(text, this.mode() === 'private' ? 'user' : 'global', this.recipientId || undefined).subscribe(() => {
      this.text = '';
    });
  }

  private matchesActiveConversation(m: ChatMessage) {
    const me = this.user()?.sub;
    if (!me) return false;
    if (this.mode() === 'global') return m.targetType !== 'user';
    if (!this.recipientId || m.targetType !== 'user') return false;
    return (m.userId === me && m.recipientId === this.recipientId) || (m.userId === this.recipientId && m.recipientId === me);
  }

  private markReadSoon() {
    setTimeout(() => {
      const mode = this.mode();
      const userId = mode === 'private' ? this.recipientId : undefined;
      if (mode === 'private' && !userId) return;
      this.api.markRead(mode, userId).subscribe(() => {
        this.messages.update(list => list.map(m => ({ ...m, read: true })));
        this.allMessages.update(list => list.map(m => this.matchesActiveConversation(m) ? { ...m, read: true } : m));
      });
    }, 250);
  }

  private upsert(list: ChatMessage[], msg: ChatMessage) {
    return list.some(x => x._id === msg._id) ? list.map(x => x._id === msg._id ? msg : x) : [...list, msg];
  }

  private mergeAll(messages: ChatMessage[]) {
    this.allMessages.update(list => messages.reduce((acc, m) => this.upsert(acc, m), list));
  }
}
