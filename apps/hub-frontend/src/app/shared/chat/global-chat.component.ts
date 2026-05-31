import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatApiService, ChatMessage } from './global-chat.service';
import { RealtimeService } from '../realtime/realtime.service';

@Component({
  selector: 'app-global-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="chat">
      <header><h2>Chat utenti</h2><p>I messaggi si cancellano automaticamente dopo 1 ora.</p></header>
      <div class="chat__list">
        <article *ngFor="let m of messages()">
          <strong>{{ m.username || m.email }}</strong>
          <p>{{ m.text }}</p>
          <small>{{ m.createdAt | date:'shortTime' }} · scade {{ m.expiresAt | date:'shortTime' }}</small>
        </article>
      </div>
      <form (ngSubmit)="send()">
        <input [(ngModel)]="text" name="text" maxlength="1000" placeholder="Scrivi un messaggio..." />
        <button>Invia</button>
      </form>
    </section>
  `,
  styles: [`.chat{max-width:820px;margin:24px auto;padding:18px}.chat__list{height:55vh;overflow:auto;border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:14px}.chat article{padding:10px 0;border-bottom:1px solid rgba(255,255,255,.08)}form{display:flex;gap:8px;margin-top:12px}input{flex:1;padding:12px;border-radius:14px}`]
})
export class GlobalChatComponent implements OnInit {
  private api = inject(ChatApiService);
  private realtime = inject(RealtimeService);
  messages = signal<ChatMessage[]>([]);
  text = '';

  ngOnInit() {
    this.api.list().subscribe(r => this.messages.set(r.messages));
    this.realtime.on('chat:message', (m: any) => this.messages.update(list => [...list, m]));
    this.realtime.on('chat:deleted', ({ messageId }) => this.messages.update(list => list.filter(m => m._id !== messageId)));
  }

  send() {
    const text = this.text.trim();
    if (!text) return;
    this.api.send(text).subscribe(() => this.text = '');
  }
}
