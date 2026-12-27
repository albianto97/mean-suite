import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TombolaCell = number | null;
export type TombolaCard = { _id?: string; code: number; rows: TombolaCell[][]; generatedAt?: string };
export type TombolaGame = {
  _id?: string;
  name: string;
  createdBy:string;
  status: 'active' | 'closed';
  drawnNumbers: number[];
  currentNumber?: number | null;
  createdAt?: string;
  updatedAt?: string;
  concludedAt?: string | null;
};
export type TombolaAnalysis = { rowHits: number[]; lastWin: 'ambo'|'terno'|'quaterna'|'cinquina'|'tombola'|null; allHit: boolean };

@Injectable({ providedIn: 'root' })
export class TombolaService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/tombola`;

  cards(): Observable<{ cards: TombolaCard[]; count: number }> { return this.http.get<{ cards: TombolaCard[]; count: number }>(`${this.base}/cards`); }
  generateCards(replace = true): Observable<{ ok: boolean; count: number; message?: string }> { return this.http.post<{ ok: boolean; count: number; message?: string }>(`${this.base}/cards/generate`, { replace }); }
  card(code: number, gameId?: string): Observable<{ card: TombolaCard; game: TombolaGame | null; analysis: TombolaAnalysis }> {
    const url = gameId ? `${this.base}/cards/${code}?gameId=${gameId}` : `${this.base}/cards/${code}`;
    return this.http.get<{ card: TombolaCard; game: TombolaGame | null; analysis: TombolaAnalysis }>(url);
  }
  games(): Observable<{ games: TombolaGame[] }> { return this.http.get<{ games: TombolaGame[] }>(`${this.base}/games`); }
  activeGame(): Observable<{ game: TombolaGame | null }> { return this.http.get<{ game: TombolaGame | null }>(`${this.base}/games/active`); }
  createGame(name: string): Observable<{ game: TombolaGame }> { return this.http.post<{ game: TombolaGame }>(`${this.base}/games`, { name }); }
  draw(gameId: string, number?: number): Observable<{ game: TombolaGame }> { return this.http.patch<{ game: TombolaGame }>(`${this.base}/games/${gameId}/draw`, number ? { number } : {}); }
  undo(gameId: string): Observable<{ game: TombolaGame; removed?: number }> { return this.http.patch<{ game: TombolaGame; removed?: number }>(`${this.base}/games/${gameId}/undo`, {}); }
  close(gameId: string): Observable<{ ok: boolean; deletedGameId: string; message: string }> { return this.http.patch<{ ok: boolean; deletedGameId: string; message: string }>(`${this.base}/games/${gameId}/close`, {}); }
}
