import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {SpeseBudget, SpeseBudgetService} from "../../../core/spese/spese-budget.service";

@Component({
  selector: 'app-budget-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="budget">
      <h2>Budget categorie</h2>
      <form (ngSubmit)="save()" class="form">
        <input [(ngModel)]="draft.category" name="category" placeholder="Categoria" required>
        <input [(ngModel)]="draft.limitAmount" name="limitAmount" type="number" placeholder="Limite" required>
        <button>Salva budget</button>
      </form>
      <article *ngFor="let b of budgets" class="row">
        <strong>{{ b.category }}</strong>
        <span>{{ b.limitAmount | currency:'EUR' }}</span>
        <button (click)="remove(b)">Elimina</button>
      </article>
    </section>
  `,
  styles: [`.budget{display:grid;gap:12px}.form,.row{display:flex;gap:8px;align-items:center}.row{padding:12px;border:1px solid #ddd;border-radius:14px}`]
})
export class BudgetManagerComponent implements OnInit {
  private api = inject(SpeseBudgetService);
  year = new Date().getFullYear();
  budgets: SpeseBudget[] = [];
  draft: Partial<SpeseBudget> = { year: this.year, category: '', limitAmount: 0, month: null };

  ngOnInit() { this.load(); }
  load() { this.api.list(this.year).subscribe(r => this.budgets = r.budgets); }
  save() { this.api.save(this.draft).subscribe(() => { this.draft = { year: this.year, category: '', limitAmount: 0, month: null }; this.load(); }); }
  remove(b: SpeseBudget) { this.api.delete(b._id).subscribe(() => this.load()); }
}
