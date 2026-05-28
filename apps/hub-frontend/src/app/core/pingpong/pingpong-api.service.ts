import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PingpongMatch, PingpongPlayer, PingpongSet, PingpongTournament } from './pingpong.models';

@Injectable({ providedIn: 'root' })
export class PingpongApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/pingpong`;

  me(): Observable<{ player: PingpongPlayer }> { return this.http.get<{ player: PingpongPlayer }>(`${this.baseUrl}/players/me`); }
  updateMe(username: string): Observable<{ player: PingpongPlayer }> { return this.http.patch<{ player: PingpongPlayer }>(`${this.baseUrl}/players/me`, { username }); }
  listPlayers(): Observable<{ players: PingpongPlayer[] }> { return this.http.get<{ players: PingpongPlayer[] }>(`${this.baseUrl}/players`); }
  ranking(): Observable<{ ranking: { position: number; player: PingpongPlayer }[] }> { return this.http.get<{ ranking: { position: number; player: PingpongPlayer }[] }>(`${this.baseUrl}/players/ranking`); }
  doublePairsRanking(): Observable<{ ranking: any[] }> { return this.http.get<{ ranking: any[] }>(`${this.baseUrl}/rankings/double-pairs`); }
  bestDoublePlayersRanking(): Observable<{ ranking: any[] }> { return this.http.get<{ ranking: any[] }>(`${this.baseUrl}/rankings/best-double-players`); }
  totalRanking(): Observable<{ ranking: any[] }> { return this.http.get<{ ranking: any[] }>(`${this.baseUrl}/rankings/total`); }
  profile(id: string): Observable<{ player: PingpongPlayer; matches: PingpongMatch[]; h2h: any }> { return this.http.get<{ player: PingpongPlayer; matches: PingpongMatch[]; h2h: any }>(`${this.baseUrl}/players/${id}`); }
  listMatches(): Observable<{ matches: PingpongMatch[] }> { return this.http.get<{ matches: PingpongMatch[] }>(`${this.baseUrl}/matches`); }

  createSingleMatch(payload: { player1Id: string; player2Id: string; bestOf: 1 | 3 | 5; pointsToWin: 11 | 21; sets: PingpongSet[]; tournamentId?: string | null; scheduledMatchId?: string | null; }): Observable<{ match: PingpongMatch }> {
    return this.http.post<{ match: PingpongMatch }>(`${this.baseUrl}/matches/single`, payload);
  }

  createDoubleMatch(payload: { team1PlayerIds: string[]; team2PlayerIds: string[]; bestOf: 1 | 3 | 5; pointsToWin: 11 | 21; sets: PingpongSet[]; tournamentId?: string | null; scheduledMatchId?: string | null; }): Observable<{ match: PingpongMatch }> {
    return this.http.post<{ match: PingpongMatch }>(`${this.baseUrl}/matches/double`, payload);
  }

  listTournaments(): Observable<{ tournaments: PingpongTournament[] }> { return this.http.get<{ tournaments: PingpongTournament[] }>(`${this.baseUrl}/tournaments`); }
  getTournament(id: string): Observable<{ tournament: PingpongTournament; sortedStandings?: any[] }> { return this.http.get<{ tournament: PingpongTournament; sortedStandings?: any[] }>(`${this.baseUrl}/tournaments/${id}`); }
  adminOverview(): Observable<{ stats: any; latest: PingpongTournament[] }> { return this.http.get<{ stats: any; latest: PingpongTournament[] }>(`${this.baseUrl}/tournaments/admin/overview`); }

  createTournament(payload: {
    name: string; type: 'single' | 'double'; format: 'round_robin' | 'single_elimination'; playerIds?: string[]; pairs?: string[][];
    startDate?: string | null; rules: { bestOf: 1 | 3 | 5; pointsToWin: 11 | 21; tournamentKFactor?: number; thirdPlaceFinal?: boolean };
  }): Observable<{ tournament: PingpongTournament }> { return this.http.post<{ tournament: PingpongTournament }>(`${this.baseUrl}/tournaments`, payload); }

  startTournament(id: string): Observable<{ tournament: PingpongTournament }> { return this.http.post<{ tournament: PingpongTournament }>(`${this.baseUrl}/tournaments/${id}/start`, {}); }
  regenerateSchedule(id: string, startDate?: string | null): Observable<{ tournament: PingpongTournament }> { return this.http.post<{ tournament: PingpongTournament }>(`${this.baseUrl}/tournaments/${id}/regenerate-schedule`, { startDate }); }
}
