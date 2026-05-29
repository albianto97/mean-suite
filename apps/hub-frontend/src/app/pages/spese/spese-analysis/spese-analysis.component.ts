import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

type SpeseLegend = {
  _id: string;
  description: string;
  category: string;
  priority: string;
  color: string;
};

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './spese-analysis.component.html',
  styleUrls: ['./spese-analysis.component.css'],
})
export class SpeseAnalysisComponent implements OnInit {
  private http = inject(HttpClient);

  year = new Date().getFullYear();
  years = [2024, 2025, 2026, 2027];

  monthly: any[] = [];
  anomalies: any[] = [];

  legends: SpeseLegend[] = [];
  categories: string[] = [];
  priorities: string[] = [];

  selectedCategory = '';
  selectedPriority = '';

  ngOnInit() {
    this.loadLegends();
    this.load();
  }

  loadLegends() {
    this.http
        .get<any>(`${environment.apiBaseUrl}/api/spese/legends`)
        .subscribe((res) => {
          this.legends = Array.isArray(res) ? res : res.legends ?? [];

          this.categories = [...new Set(
              this.legends
                  .map((l) => l.category)
                  .filter(Boolean)
          )].sort();

          this.priorities = [...new Set(
              this.legends
                  .map((l) => l.priority)
                  .filter(Boolean)
          )].sort();
        });
  }

  load() {
    const params = new URLSearchParams();
    params.set('year', String(this.year));

    if (this.selectedCategory) {
      params.set('category', this.selectedCategory);
    }

    if (this.selectedPriority) {
      params.set('priority', this.selectedPriority);
    }

    this.http
        .get<any>(`${environment.apiBaseUrl}/api/spese/analysis/yearly?${params.toString()}`)
        .subscribe((res) => {
          this.monthly = res.monthly ?? [];
          this.anomalies = res.anomalies ?? [];
        });
  }

  resetFilters() {
    this.selectedCategory = '';
    this.selectedPriority = '';
    this.load();
  }
}