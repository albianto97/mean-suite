import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';

@Component({
  selector: 'app-pingpong-admin',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './pingpong-admin.component.html',
  styleUrls: ['./pingpong-admin.component.css'],
})
export class PingpongAdminComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  stats = signal<any>(null);
  latest = signal<any[]>([]);
  ngOnInit() { this.api.adminOverview().subscribe({ next: r => { this.stats.set(r.stats); this.latest.set(r.latest); } }); }
}
