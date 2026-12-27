import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SpeseApiService } from '../../../core/spese/spese-api.service';
import { SpeseLegend } from '../../../core/spese/spese.models';

@Component({
  selector: 'app-spese-movement-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './spese-movement-form.component.html',
  styleUrls: ['./spese-movement-form.component.css'],
})
export class SpeseMovementFormComponent implements OnInit {
  private api = inject(SpeseApiService);
  private router = inject(Router);

  legends: SpeseLegend[] = [];
  selectedLegend: SpeseLegend | null = null;
  form = { description: '', amount: 0, date: new Date().toISOString().slice(0, 10), notes: '' };
  error = '';

  ngOnInit() {
    this.api.listLegends().subscribe({
      next: (r) => {
        this.legends = r.legends;
        if (!this.form.description && this.legends.length) this.selectDescription(this.legends[0].description);
      },
      error: (e) => (this.error = e.error?.error || 'Errore caricamento legenda'),
    });
  }

  selectDescription(description: string) {
    this.form.description = description;
    this.selectedLegend = this.legends.find((l) => l.description === description) ?? null;
  }

  save() {
    this.error = '';
    if (!this.form.description) {
      this.error = 'Scegli una descrizione dalla legenda';
      return;
    }
    this.api.createMovement(this.form).subscribe({
      next: () => this.router.navigateByUrl('/spese/movimenti'),
      error: (e) => (this.error = e.error?.error || 'Errore salvataggio'),
    });
  }
}
