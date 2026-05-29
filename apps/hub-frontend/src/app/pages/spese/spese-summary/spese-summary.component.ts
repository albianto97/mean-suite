import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SpeseApiService } from '../../../core/spese/spese-api.service';
import { SpeseExportService } from '../../../core/spese/spese-export.service';
import { SpeseSummaryResponse } from '../../../core/spese/spese.models';

@Component({ selector: 'app-spese-summary', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './spese-summary.component.html', styleUrls: ['./spese-summary.component.css'] })
export class SpeseSummaryComponent implements OnInit {
  private api = inject(SpeseApiService); private exporter = inject(SpeseExportService);
  months = this.exporter.months;
  year = new Date().getFullYear();
  summary: SpeseSummaryResponse | null = null;
  expanded = new Set<string>();
  loading = false;
  ngOnInit(){ this.load(); }
  load(){ this.loading=true; this.api.summary(this.year).subscribe({next:r=>{this.summary=r;this.loading=false;}, error:()=>this.loading=false}); }
  toggle(key:string){ this.expanded.has(key) ? this.expanded.delete(key) : this.expanded.add(key); }
  isOpen(key:string){ return this.expanded.has(key); }
  money(v:number){ return new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(v||0); }
  exportExcel(){ if(this.summary) this.exporter.exportExcel(this.summary); }
  exportPDF(){ if(this.summary) this.exporter.exportPDF(this.summary); }
}
