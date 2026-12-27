import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { PackingItem, TripAnswers } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';

@Component({
  standalone: true,
  selector: 'app-valigia-wizard',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './valigia-wizard.component.html',
  styleUrls: ['./valigia-wizard.component.css']
})
export class ValigiaWizardComponent {
  private fb = inject(FormBuilder);
  private api = inject(ValigiaApiService);
  private router = inject(Router);
  step = 0;
  items: PackingItem[] = [];
  weatherHint = '';
  weatherInfo: any = null;
  activities: string[] = [];
  activityOptions = [
    { key: 'trekking', label: 'Trekking' }, { key: 'piscina', label: 'Piscina' }, { key: 'palestra', label: 'Palestra' },
    { key: 'cena_elegante', label: 'Cena elegante' }, { key: 'cerimonia', label: 'Cerimonia' }, { key: 'serate', label: 'Serate' },
  ];

  form = this.fb.nonNullable.group({
    title: ['', Validators.required], destinationCity: [''], startDate: [''], days: [3, [Validators.required, Validators.min(1)]], tripType: ['vacanza'],
    destinationType: ['citta'], season: ['estate'], cold: [false], rain: [false], hot: [false],
    transport: ['auto'], luggageType: ['grande'], accommodation: ['hotel'], laundry: [false], style: ['standard'],
  });

  hasActivity(key: string) { return this.activities.includes(key); }
  toggleActivity(key: string) { this.activities = this.hasActivity(key) ? this.activities.filter(a => a !== key) : [...this.activities, key]; }
  answers(): TripAnswers {
    const v = this.form.getRawValue() as any;
    return { ...v, activities: this.activities, weather: { cold: v.cold, rain: v.rain, hot: v.hot } };
  }
  preview() {
    if (!this.form.valid) return;
    this.api.generateTrip(this.answers()).subscribe(({ items, weatherHint, weatherInfo }) => {
      this.items = items;
      this.weatherInfo = weatherInfo || null;
      this.weatherHint = weatherInfo?.summary || weatherHint || '';
    });
  }
  save() { if (this.form.valid) this.api.createTrip(this.answers()).subscribe(({ trip }) => this.router.navigate(['/valigia', trip._id])); }
}
