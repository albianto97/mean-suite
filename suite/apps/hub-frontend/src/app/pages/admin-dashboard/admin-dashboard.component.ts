import {getProjectLabel} from '../../core/projects/project.config';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardService, AdminOverview } from '../../core/admin/admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['../admin-shared.css','./admin-dashboard.component.css']})
export class AdminDashboardComponent {
  private api = inject(AdminDashboardService);
  data = signal<AdminOverview | null>(null);
  error=signal(false);
  label=getProjectLabel;
  metrics:Record<string,string>={spese:'Movimenti',frigo:'Prodotti in frigo',regali_eventi:'Eventi regalo',regali_prodotti:'Idee regalo',regali_prenotazioni:'Prenotazioni',pingpong_match:'Partite di ping pong',valigia_viaggi:'Viaggi'};
  constructor(){this.load()}
  load(){
    this.error.set(false);
    this.api.overview().subscribe({next:d=>this.data.set(d),error:()=>this.error.set(true)});
  }
}
