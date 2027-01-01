import {ViewEncapsulation} from '@angular/core';
import {Drafts} from '../../../voice';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SpeseRecurringMovement } from '../../../core/spese/spese.models';
import { SpeseRecurringService } from '../../../core/spese/spese-recurring.service';
import { SpeseApiService } from '../../../core/spese/spese-api.service';

@Component({
  encapsulation:ViewEncapsulation.ShadowDom,
  selector: 'app-spese-recurring',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './spese-recurring.component.html',
  styleUrls: ['../simple.css'],
})
export class SpeseRecurringComponent implements OnInit {
  private readonly api = inject(SpeseRecurringService);
  private readonly speseApi = inject(SpeseApiService);

  recurring: SpeseRecurringMovement[] = [];
  descriptions: string[] = [];
  year = new Date().getFullYear();
  month = new Date().getMonth() + 1;
  message = '';
  error = '';

  draft: Partial<SpeseRecurringMovement> = {
    description: '',
    amount: 0,
    note: '',
    frequency: 'monthly',
    dayOfMonth: 1,
    active: true,
  };

  fromBook=inject(Drafts).take('spese');
  ngOnInit() {
    if(this.fromBook?.startsWith('{')){
      const {amount,name,date,sourceKey}=JSON.parse(this.fromBook);
      this.draft={...this.draft,sourceKey,note:name,amount,dayOfMonth:Math.min(28,Number(date.slice(-2)))};
      this.message='Scegli una descrizione e verifica il giorno di addebito. Sono disponibili i giorni da 1 a 28.'
    }
    this.loadLegends();
    this.load();
  }

  loadLegends() {
    this.speseApi.listLegends().subscribe({
      next: (res) => this.descriptions = [...new Set((res.legends ?? []).map(l => l.description).filter(Boolean))].sort(),
      error: () => this.descriptions = [],
    });
  }

  load() {
    this.api.list().subscribe({
      next: (res) => this.recurring = res.recurring ?? [],
      error: () => this.error = 'Impossibile caricare i movimenti ricorrenti.',
    });
  }

  save() {
    this.message = '';
    this.error = '';
    if (!this.draft.description || !this.draft.amount || this.draft.amount<=0 || !this.draft.dayOfMonth || this.draft.dayOfMonth>28 || this.draft.dayOfMonth<1) {
      this.error = 'Verifica descrizione, importo e giorno (1–28).';
      return;
    }
    this.api.create(this.draft).subscribe({
      next: () => {
        this.message = 'Movimento ricorrente salvato.';
        this.draft = { description: '', amount: 0, note: '', frequency: 'monthly', dayOfMonth: 1, active: true };
        this.load();
      },
      error: (err) => this.error = err?.error?.error ?? 'Salvataggio non riuscito.',
    });
  }

  toggle(item: SpeseRecurringMovement) {
    this.api.update(item._id, { active: !item.active }).subscribe(() => this.load());
  }

  remove(item: SpeseRecurringMovement) {
    this.api.delete(item._id).subscribe(() => this.load());
  }

  generate() {
    this.message = '';
    this.error = '';
    this.api.generate(this.year, this.month).subscribe({
      next: (res) => {
        this.message = `Generati ${res.created.length} movimenti. Saltati ${res.skipped.length}.`;
      },
      error: (err) => this.error = err?.error?.error ?? 'Generazione non riuscita.',
    });
  }
}
