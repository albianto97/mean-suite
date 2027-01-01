import { Input, Component, inject, signal } from '@angular/core';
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
  templateUrl: './assistant.component.html',
  styleUrls: ['./assistant.component.css']})
export class AssistantComponent {
  private http = inject(HttpClient);
  @Input() set prompt(value:string){if(value)this.useSuggestion(value)}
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
