import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PackingItem, ValigiaPreset } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

@Component({
  standalone: true,
  selector: 'app-valigia-presets',
  imports: [CommonModule, FormsModule],
  templateUrl: './valigia-presets.component.html',
  styleUrls: ['./valigia-presets.component.css'],
})
export class ValigiaPresetsComponent implements OnInit {
  private readonly api = inject(ValigiaApiService);

  presets: ValigiaPreset[] = [];
  loading = false;
  saving = false;
  errorMessage = '';
  name = '';
  description = '';
  itemLabel = '';
  items: PackingItem[] = [];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.api.listPresets().subscribe({
      next: ({ presets }) => {
        this.presets = presets;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante il caricamento preset.';
        this.loading = false;
      },
    });
  }

  addItem(): void {
    const label = this.itemLabel.trim();
    if (!label) return;
    this.items = [
      ...this.items,
      {
        key: label.toLowerCase().replace(/\s+/g, '-'),
        label,
        qty: 1,
        category: 'extra',
        checked: false,
        custom: true,
      },
    ];
    this.itemLabel = '';
  }

  removeDraftItem(item: PackingItem): void {
    this.items = this.items.filter((candidate) => candidate !== item);
  }

  create(): void {
    if (!this.name.trim() || this.saving) return;
    this.saving = true;
    this.errorMessage = '';

    this.api.createPreset({ name: this.name.trim(), description: this.description.trim(), items: this.items }).subscribe({
      next: ({ preset }) => {
        this.presets = [preset, ...this.presets];
        this.name = '';
        this.description = '';
        this.items = [];
        this.saving = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante la creazione preset.';
        this.saving = false;
      },
    });
  }

  deletePreset(preset: ValigiaPreset): void {
    if (preset.global || this.saving || !confirm('Eliminare questo preset?')) return;
    this.saving = true;
    this.api.deletePreset(preset._id).subscribe({
      next: () => {
        this.presets = this.presets.filter((item) => item._id !== preset._id);
        this.saving = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante l’eliminazione preset.';
        this.saving = false;
      },
    });
  }
}
