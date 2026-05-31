import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-page-shell',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="page-shell">
      <header class="page-shell__header" *ngIf="title || subtitle">
        <div>
          <p class="page-shell__eyebrow" *ngIf="eyebrow">{{ eyebrow }}</p>
          <h1>{{ title }}</h1>
          <p *ngIf="subtitle">{{ subtitle }}</p>
        </div>
        <div class="page-shell__actions"><ng-content select="[actions]"></ng-content></div>
      </header>
      <ng-content></ng-content>
    </section>
  `,
  styleUrl: './page-shell.component.scss'
})
export class PageShellComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() eyebrow = '';
}
