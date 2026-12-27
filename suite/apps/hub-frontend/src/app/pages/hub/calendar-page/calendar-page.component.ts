import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CalendarApiService, CalendarEvent } from '../../../core/calendar/calendar-api.service';

@Component({
  selector: 'app-calendar-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './calendar-page.component.html',
  styleUrls: ['./calendar-page.component.css'],
})
export class CalendarPageComponent {
  private api = inject(CalendarApiService);
  events = signal<CalendarEvent[]>([]);
  loading = signal(false);

  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true);
    this.api.events().subscribe({ next: r => { this.events.set(r.events || []); this.loading.set(false); }, error: () => this.loading.set(false) });
  }
}
