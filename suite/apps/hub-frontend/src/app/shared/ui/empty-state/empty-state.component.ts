import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss'
})
export class EmptyStateComponent {
  @Input() icon = '∅';
  @Input() title = 'Nessun dato';
  @Input() message = 'Non ci sono elementi da mostrare.';
}
