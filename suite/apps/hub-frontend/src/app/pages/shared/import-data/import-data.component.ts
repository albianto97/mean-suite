import {ViewEncapsulation} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ImportDataService, ImportResult } from '../../../core/import/import-data.service';

@Component({
  encapsulation:ViewEncapsulation.ShadowDom,
  selector: 'app-import-data',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './import-data.component.html',
  styleUrls: ['../../spese/simple.css']})
export class ImportDataComponent {
  private route = inject(ActivatedRoute);
  private api = inject(ImportDataService);
  projectKey = signal(this.route.snapshot.data['projectKey'] || this.route.snapshot.paramMap.get('projectKey') || 'spese');
  result = signal<ImportResult | null>(null);
  error = signal('');

  file?:File;
  busy=false;
  fileSelected(event: Event) {
    this.file=(event.target as HTMLInputElement).files?.[0];
    this.error.set('');this.result.set(null);
  }
  async submit(){
    if(!this.file||this.busy)return;
    const file=this.file;
    this.busy=true;
    const next=(r:ImportResult)=>{this.result.set(r);this.file=undefined;this.busy=false};
    const error=(e:any)=>{this.error.set(e?.error?.error||'Importazione non riuscita');this.busy=false};

    this.error.set(''); this.result.set(null);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.csv')) {
      this.api.uploadCsv(this.projectKey(), file).subscribe({next,error});
      return;
    }
    try {
      const { readSheet } = await import('read-excel-file/browser');
      const data = await readSheet(file);
      const headers = (data[0] || []).map((value) => String(value ?? '').trim());
      const rows = data.slice(1).map((values) =>
        Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])),
      ).filter((record) => Object.values(record).some((value) => value !== ''));
      this.api.uploadRows(this.projectKey(), rows).subscribe({next,error});
    } catch {this.busy=false; this.error.set('File Excel non leggibile'); }
  }
}
