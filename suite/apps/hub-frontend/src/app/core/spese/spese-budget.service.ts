import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {environment} from "../../../environments/environment";

export type SpeseBudget = {
  _id: string;
  year: number;
  month: number | null;
  category: string;
  priority?: string;
  limitAmount: number;
  color?: string;
};

@Injectable({ providedIn: 'root' })
export class SpeseBudgetService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/spese/budgets`;

  list(year: number) { return this.http.get<{ budgets: SpeseBudget[] }>(`${this.base}?year=${year}`); }
  save(payload: Partial<SpeseBudget>) { return this.http.post<{ budget: SpeseBudget }>(this.base, payload); }
  delete(id: string) { return this.http.delete<{ ok: true }>(`${this.base}/${id}`); }
}
