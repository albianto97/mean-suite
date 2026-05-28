import { Injectable, inject } from '@angular/core';
import { SocketService } from '../socket/socket.service';

@Injectable({ providedIn: 'root' })
export class PingpongRealtimeService {
  private readonly socket = inject(SocketService);

  join() { this.socket.joinProject('pingpong'); }
  leave() { this.socket.leaveProject('pingpong'); }

  onTournamentLive(cb: (payload: { tournamentId: string; event: string }) => void) {
    this.socket.off('pingpong:tournament-live');
    this.socket.on('pingpong:tournament-live', cb);
  }

  onTournamentCreated(cb: (payload: { tournamentId: string }) => void) {
    this.socket.off('pingpong:tournament-created');
    this.socket.on('pingpong:tournament-created', cb);
  }
}
