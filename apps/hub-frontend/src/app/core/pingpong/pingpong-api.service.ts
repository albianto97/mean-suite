import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PingpongMatch, PingpongPlayer, PingpongSet, PingpongTournament } from './pingpong.models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PingpongApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/pingpong`;

  me(): Observable<{ player: PingpongPlayer }> {
    return this.http.get<{ player: PingpongPlayer }>(`${this.baseUrl}/players/me`);
  }

  updateMe(username: string): Observable<{ player: PingpongPlayer }> {
    return this.http.patch<{ player: PingpongPlayer }>(`${this.baseUrl}/players/me`, { username });
  }

  listPlayers(): Observable<{ players: PingpongPlayer[] }> {
    return this.http.get<{ players: PingpongPlayer[] }>(`${this.baseUrl}/players`);
  }

  ranking(): Observable<{ ranking: { position: number; player: PingpongPlayer }[] }> {
    return this.http.get<{ ranking: { position: number; player: PingpongPlayer }[] }>(`${this.baseUrl}/players/ranking`);
  }

  profile(id: string): Observable<{ player: PingpongPlayer; matches: PingpongMatch[]; h2h: any }> {
    return this.http.get<{ player: PingpongPlayer; matches: PingpongMatch[]; h2h: any }>(`${this.baseUrl}/players/${id}`);
  }

  listMatches(): Observable<{ matches: PingpongMatch[] }> {
    return this.http.get<{ matches: PingpongMatch[] }>(`${this.baseUrl}/matches`);
  }

  createSingleMatch(payload: {
    player1Id: string;
    player2Id: string;
    bestOf: 1 | 3;
    pointsToWin: 11 | 21;
    sets: PingpongSet[];
    tournamentId?: string | null;
    scheduledMatchId?: string | null;
  }): Observable<{ match: PingpongMatch }> {
    return this.http.post<{ match: PingpongMatch }>(`${this.baseUrl}/matches/single`, payload);
  }

  listTournaments(): Observable<{ tournaments: PingpongTournament[] }> {
    return this.http.get<{ tournaments: PingpongTournament[] }>(`${this.baseUrl}/tournaments`);
  }

  getTournament(id: string): Observable<{ tournament: PingpongTournament }> {
    return this.http.get<{ tournament: PingpongTournament }>(`${this.baseUrl}/tournaments/${id}`);
  }

  createTournament(payload: { name: string; playerIds: string[]; rules: { bestOf: 1 | 3; pointsToWin: 11 | 21 } }): Observable<{ tournament: PingpongTournament }> {
    return this.http.post<{ tournament: PingpongTournament }>(`${this.baseUrl}/tournaments`, payload);
  }

  generateRoundRobin(id: string): Observable<{ tournament: PingpongTournament }> {
    return this.http.post<{ tournament: PingpongTournament }>(`${this.baseUrl}/tournaments/${id}/generate-round-robin`, {});
  }
}
