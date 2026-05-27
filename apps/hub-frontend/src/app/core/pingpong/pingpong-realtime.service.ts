import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SocketService } from '../socket/socket.service';

@Injectable({ providedIn: 'root' })
export class PingpongRealtimeService {
  private readonly socket = inject(SocketService);

  onMatchCreated(): Observable<{ matchId: string }> {
    return new Observable(subscriber => {
      const handler = (payload: { matchId: string }) => subscriber.next(payload);
      this.socket.connect();
      this.socket.on('pingpong:match-created', handler);
      return () => this.socket.off('pingpong:match-created', handler);
    });
  }
}
