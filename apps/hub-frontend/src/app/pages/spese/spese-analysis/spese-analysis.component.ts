import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {environment} from "../../../../environments/environment";

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page">
      <h1>Analisi annuale</h1>
      <table>
        <tr><th>Mese</th><th>Entrate</th><th>Spese</th><th>Netto</th></tr>
        <tr *ngFor="let m of monthly">
          <td>{{ m.month }}</td><td>{{ m.income | currency:'EUR' }}</td><td>{{ m.expense | currency:'EUR' }}</td><td>{{ m.net | currency:'EUR' }}</td>
        </tr>
      </table>
      <h2>Anomalie</h2>
      <p *ngFor="let a of anomalies">{{ a.reason }}</p>
    </section>
  `,
  styles: [`.page{padding:24px;max-width:1000px;margin:0 auto}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd}`]
})
export class SpeseAnalysisComponent {
  private http = inject(HttpClient);
  monthly: any[] = [];
  anomalies: any[] = [];

  ngOnInit() {
    const year = new Date().getFullYear();
    this.http.get<any>(`${environment.apiBaseUrl}/api/spese/analysis/yearly?year=${year}`).subscribe(r => {
      this.monthly = r.monthly;
      this.anomalies = r.anomalies;
    });
  }
}
