import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { SanremoBadge } from '../../../../core/sanremo/sanremo-advanced.models';

@Component({
  selector: 'app-sanremo-badge-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sanremo-badge-list.component.html',
  styleUrls: ['./sanremo-badge-list.component.css'],
})
export class SanremoBadgeListComponent {
  @Input() badges: SanremoBadge[] = [];
}
