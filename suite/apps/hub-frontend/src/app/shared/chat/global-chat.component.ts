import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatApiService, ChatMessage, ChatUser } from './global-chat.service';
import { RealtimeService } from '../realtime/realtime.service';
import { UserStore } from '../../core/auth/user-store.service';

@Component({
  selector: 'app-global-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './global-chat.component.html',
  styleUrls: ['./global-chat.component.css']})
export class GlobalChatComponent implements OnInit {
  private api = inject(ChatApiService);
  private destroy = inject(DestroyRef);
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

    this.destroy.onDestroy(this.realtime.on('chat:message', (m: any) => {
      const msg = m as ChatMessage;
      this.allMessages.update(list => this.upsert(list, msg));
      if (this.matchesActiveConversation(msg)) {
        this.messages.update(list => this.upsert(list, msg));
        if (this.open()) this.markReadSoon();
      }
    }));

    this.destroy.onDestroy(this.realtime.on('chat:deleted', ({ messageId }) => {
      this.allMessages.update(list => list.filter(m => m._id !== messageId));
      this.messages.update(list => list.filter(m => m._id !== messageId));
    }));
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
      this.setGlobal();
      return;
    }
    this.mode.set('private');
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
