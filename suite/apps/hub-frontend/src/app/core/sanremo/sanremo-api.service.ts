import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { RankingRow, SanremoArtist, SanremoCategory, SanremoNight, SanremoVote } from './sanremo.models';

@Injectable({ providedIn: 'root' })
export class SanremoApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sanremo`;

  listNights() { return this.http.get<{ nights: SanremoNight[] }>(`${this.base}/nights`); }
  getNight(number: number) { return this.http.get<{ night: SanremoNight }>(`${this.base}/nights/${number}`); }
  listArtists() { return this.http.get<{ artists: SanremoArtist[] }>(`${this.base}/artists`); }
  myVotes(night?: number) { return this.http.get<{ votes: SanremoVote[] }>(`${this.base}/votes/my`, { params: night ? { night } : {} }); }
  saveVote(night: number, payload: { artistId: string; category: SanremoCategory; value: number }) {
    return this.http.post<{ vote: SanremoVote }>(`${this.base}/nights/${night}/votes`, payload);
  }
  ranking(night?: number) { return this.http.get<{ ranking: RankingRow[]; personalRanking: RankingRow[] }>(`${this.base}/rankings`, { params: night ? { night } : {} }); }
  dashboard() { return this.http.get<any>(`${this.base}/dashboard`); }
  savePrediction(payload: { winnerArtistId?: string | null; top5: string[]; notes?: string }) { return this.http.post<any>(`${this.base}/predictions`, payload); }
  listPredictions() { return this.http.get<any>(`${this.base}/predictions`); }

  initNights() { return this.http.post<{ ok: true }>(`${this.base}/admin/init-nights`, {}); }
  updateNight(number: number, payload: Partial<SanremoNight>) { return this.http.patch<{ night: SanremoNight }>(`${this.base}/admin/nights/${number}`, payload); }
  createArtist(payload: Partial<SanremoArtist>) { return this.http.post<{ artist: SanremoArtist }>(`${this.base}/admin/artists`, payload); }
  updateArtist(id: string, payload: Partial<SanremoArtist>) { return this.http.patch<{ artist: SanremoArtist }>(`${this.base}/admin/artists/${id}`, payload); }
  deleteArtist(id: string) { return this.http.delete<{ ok: true }>(`${this.base}/admin/artists/${id}`); }
}
