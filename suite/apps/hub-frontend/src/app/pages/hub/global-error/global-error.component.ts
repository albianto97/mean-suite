import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-global-error',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './global-error.component.html',
  styleUrl: './global-error.component.css',
})
export class GlobalErrorComponent {
  readonly message = history.state?.message || 'Si è verificato un problema.';
  readonly status = history.state?.status || '';
}
