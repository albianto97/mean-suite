import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardService, AdminOverview } from '../../core/admin/admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']})
export class AdminDashboardComponent {
  private api = inject(AdminDashboardService);
  data = signal<AdminOverview | null>(null);
  constructor(){ this.api.overview().subscribe(d => this.data.set(d)); }
}
