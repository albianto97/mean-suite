import {ViewEncapsulation} from '@angular/core';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  SpeseBudget,
  SpeseBudgetService,
} from '../../../core/spese/spese-budget.service';

type SpeseLegend = {
  _id: string;
  description: string;
  category: string;
  priority: string;
  color: string;
};

@Component({
  encapsulation:ViewEncapsulation.ShadowDom,
  selector: 'app-budget-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './budget-manager.component.html',
  styleUrls: ['../simple.css'],
})
export class BudgetManagerComponent implements OnInit {
  private api = inject(SpeseBudgetService);
  private http = inject(HttpClient);

  months="Gennaio Febbraio Marzo Aprile Maggio Giugno Luglio Agosto Settembre Ottobre Novembre Dicembre".split(" ");
  year = new Date().getFullYear();

  budgets: SpeseBudget[] = [];
  legends: SpeseLegend[] = [];
  categories: string[] = [];

  draft: Partial<SpeseBudget> = {
    year: this.year,
    category: '',
    limitAmount: 0,
    month: null,
  };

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
              this.legends.filter(l=>!l.priority.startsWith('Guadagno'))
                  .map((l) => l.category)
                  .filter(Boolean)
          )].sort();
        });
  }

  load() {
    this.api.list(this.year).subscribe((res) => {
      this.budgets = res.budgets ?? [];
    });
  }

  save() {
    if (!this.draft.category || !this.draft.limitAmount) return;

    this.api.save(this.draft).subscribe(() => {
      this.year=this.draft.year||this.year;
      this.draft = {
        year: this.year,
        category: '',
        limitAmount: 0,
        month: null,
      };

      this.load();
    });
  }

  remove(budget: SpeseBudget) {
    this.api.delete(budget._id).subscribe(() => this.load());
  }

  getCategoryColor(category: string): string {
    return this.legends.find((l) => l.category === category)?.color ?? '#64748b';
  }
}