import { CommonModule } from '@angular/common';
import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { map } from 'rxjs';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-sanremo-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sanremo-home.component.html',
  styleUrls: ['./sanremo-home.component.css'],
})
export class SanremoHomeComponent {
  readonly cast = inject(SanremoApiService).listArtists().pipe(
    map(({artists}) => artists.filter(a => a.active).sort((a,b) => a.name.localeCompare(b.name,'it')))
  );
}
