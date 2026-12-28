import {StatusComponent} from '../../../runtime';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';
import { ValigiaSettings } from '../../../core/valigia/valigia.models';

@Component({
  standalone: true,
  selector: 'app-valigia-settings',
  imports: [StatusComponent,CommonModule, FormsModule],
  templateUrl: './valigia-settings.component.html',
  styleUrls: ['./valigia-settings.component.css'],
})
export class ValigiaSettingsComponent implements OnInit {
  private readonly api = inject(ValigiaApiService);

  settings?: ValigiaSettings;
  loading = false;
  saving = false;
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.loading = true;
    this.api.getSettings().subscribe({
      next: ({ settings }) => {
        this.settings = settings;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante il caricamento impostazioni.';
        this.loading = false;
      },
    });
  }

  save(): void {
    if (!this.settings || this.saving) return;
    this.saving = true;
    this.message = '';
    this.errorMessage = '';

    this.api.updateSettings(this.settings).subscribe({
      next: ({ settings }) => {
        this.settings = settings;
        this.message = 'Impostazioni salvate.';
        this.saving = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante il salvataggio impostazioni.';
        this.saving = false;
      },
    });
  }
}
