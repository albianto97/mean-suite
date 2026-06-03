import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

type AssistantCard = { title: string; value: string | number; hint?: string; route?: string };
type AssistantResponse = { answer: string; cards: AssistantCard[]; suggestions: string[] };

@Component({
  selector: 'app-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="assistant-page albi-page card panel">
      <div class="assistant-hero">
        <div>
          <p class="eyebrow">Assistente ALBI</p>
          <h1>Domande rapide sui tuoi dati</h1>
          <p class="small">Interroga spese, frigo, regali, viaggi e ping pong con risposte sintetiche generate dagli endpoint disponibili.</p>
        </div>
      </div>

      <form class="assistant-box" (ngSubmit)="ask()">
        <input [(ngModel)]="question" name="question" placeholder="Es. Quanto ho speso questo mese? Cosa scade nel frigo?" />
        <button class="btn primary" [disabled]="loading() || question.trim().length < 2">{{ loading() ? 'Analisi…' : 'Chiedi' }}</button>
      </form>

      <div class="suggestions">
        <button class="btn" type="button" *ngFor="let s of suggestions()" (click)="useSuggestion(s)">{{ s }}</button>
      </div>

      <article class="answer" *ngIf="response() as r">
        <h2>Risposta</h2>
        <p>{{ r.answer }}</p>
        <div class="albi-stat-grid" *ngIf="r.cards.length">
          <a class="albi-stat" *ngFor="let c of r.cards" [routerLink]="c.route || null">
            <strong>{{ c.value }}</strong>
            <span>{{ c.title }}</span>
            <small>{{ c.hint }}</small>
          </a>
        </div>
      </article>
    </section>
  `,
  styles: [`
    .assistant-page{max-width:1040px;margin:0 auto}.assistant-hero h1{font-size:clamp(2rem,6vw,4rem);margin:.2rem 0}.assistant-box{display:grid;grid-template-columns:1fr auto;gap:.75rem;margin:1rem 0}.assistant-box input{border:1px solid var(--field-border);border-radius:18px;padding:1rem 1.1rem;background:var(--field-bg);color:var(--field-text);font-size:1rem}.suggestions{display:flex;gap:.55rem;flex-wrap:wrap}.answer{margin-top:1rem;padding:1rem;border-radius:20px;background:var(--surface-white);color:var(--text-on-white);border:1px solid var(--border-soft)}.answer h2{margin-top:0}.answer p{line-height:1.55}.albi-stat{text-decoration:none}@media(max-width:720px){.assistant-box{grid-template-columns:1fr}.assistant-box .btn{justify-content:center}}
  `]
})
export class AssistantComponent {
  private http = inject(HttpClient);
  question = '';
  loading = signal(false);
  response = signal<AssistantResponse | null>(null);
  suggestions = signal<string[]>([
    'Quanto ho speso questo mese?',
    'Cosa sta per scadere nel frigo?',
    'Quali regali devo ancora comprare?',
    'Quali viaggi sono vicini?',
    'Chi sta andando meglio a ping pong?'
  ]);

  ask(): void {
    const q = this.question.trim();
    if (q.length < 2 || this.loading()) return;
    this.loading.set(true);
    this.http.post<AssistantResponse>(`${environment.apiBaseUrl}/api/assistant`, { question: q }).subscribe({
      next: (res) => { this.response.set(res); this.suggestions.set(res.suggestions || this.suggestions()); this.loading.set(false); },
      error: () => { this.response.set({ answer: 'Non riesco a leggere i dati in questo momento. Controlla backend, autenticazione e permessi progetto.', cards: [], suggestions: this.suggestions() }); this.loading.set(false); }
    });
  }

  useSuggestion(text: string): void {
    this.question = text;
    this.ask();
  }
}
