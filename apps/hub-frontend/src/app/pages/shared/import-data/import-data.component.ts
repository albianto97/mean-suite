import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ImportDataService, ImportResult } from '../../../core/import/import-data.service';

@Component({
  selector: 'app-import-data',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './import-data.component.html',
  styleUrls: ['./import-data.component.css']})
export class ImportDataComponent {
  private route = inject(ActivatedRoute);
  private api = inject(ImportDataService);
  projectKey = signal(this.route.snapshot.data['projectKey'] || this.route.snapshot.paramMap.get('projectKey') || 'spese');
  result = signal<ImportResult | null>(null);
  error = signal('');

  async fileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.error.set(''); this.result.set(null);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.csv')) {
      this.api.uploadCsv(this.projectKey(), file).subscribe({ next: r => this.result.set(r), error: e => this.error.set(e?.error?.error || 'Import CSV non riuscito') });
      return;
    }
    try {
      const { readSheet } = await import('read-excel-file/browser');
      const data = await readSheet(file);
      const headers = (data[0] || []).map((value) => String(value ?? '').trim());
      const rows = data.slice(1).map((values) =>
        Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])),
      ).filter((record) => Object.values(record).some((value) => value !== ''));
      this.api.uploadRows(this.projectKey(), rows).subscribe({ next: r => this.result.set(r), error: e => this.error.set(e?.error?.error || 'Import Excel non riuscito') });
    } catch { this.error.set('File Excel non leggibile'); }
  }
}
