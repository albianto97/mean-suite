import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import * as XLSX from 'xlsx';
import { ImportDataService, ImportResult } from '../../../core/import/import-data.service';

@Component({
  selector: 'app-import-data',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="import-page panel">
    <p class="badge">Import</p>
    <h1>Importa dati {{ projectKey() }}</h1>
    <p class="small">CSV gestito dal backend. Excel/XLSX viene letto nel browser e inviato come righe JSON.</p>
    <input type="file" accept=".csv,.xlsx,.xls" (change)="fileSelected($event)">
    <div class="help">
      <strong>Colonne riconosciute</strong>
      <p><b>Spese:</b> description/descrizione, amount/importo, date/data, notes/note.</p>
      <p><b>Frigo:</b> name/nome, quantity/quantita, expiryDate/scadenza, category/categoria, location/posizione.</p>
      <p><b>Regali:</b> type/tipo, title/nome/regalo, price/prezzo, status/stato, visibility/visibilita.</p>
    </div>
    <div class="result" *ngIf="result() as r">
      <h2>Import completato</h2>
      <p>Righe lette: <strong>{{ r.rows }}</strong></p>
      <p *ngIf="r.errors?.length">Errori: {{ r.errors?.length }}</p>
      <ul><li *ngFor="let e of r.errors">Riga {{ e.row }}: {{ e.error }}</li></ul>
    </div>
    <p class="error" *ngIf="error()">{{ error() }}</p>
  </section>
  `,
  styles: [`.import-page{max-width:860px;margin:0 auto;display:grid;gap:1rem}.import-page h1{margin:.1rem 0;font-size:clamp(2rem,5vw,3rem)}input{padding:1rem;border-radius:18px;background:#fff;color:#111;border:1px solid rgba(15,23,42,.14)}.help,.result{padding:1rem;border-radius:18px;background:rgba(15,23,42,.04)}.small,.help p{color:var(--muted)}.error{color:#b91c1c;font-weight:900}`]
})
export class ImportDataComponent {
  private route = inject(ActivatedRoute);
  private api = inject(ImportDataService);
  projectKey = signal(this.route.snapshot.data['projectKey'] || this.route.snapshot.paramMap.get('projectKey') || 'spese');
  result = signal<ImportResult | null>(null);
  error = signal('');

  fileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.error.set(''); this.result.set(null);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.csv')) {
      this.api.uploadCsv(this.projectKey(), file).subscribe({ next: r => this.result.set(r), error: e => this.error.set(e?.error?.error || 'Import CSV non riuscito') });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const workbook = XLSX.read(reader.result, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
        this.api.uploadRows(this.projectKey(), rows).subscribe({ next: r => this.result.set(r), error: e => this.error.set(e?.error?.error || 'Import Excel non riuscito') });
      } catch { this.error.set('File Excel non leggibile'); }
    };
    reader.readAsArrayBuffer(file);
  }
}
