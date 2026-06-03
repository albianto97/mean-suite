import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/preferences/theme.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly themeService = inject(ThemeService);

  email = '';
  password = '';
  loading = false;
  error = '';

  toggleTheme(): void { this.themeService.toggle(); }

  register() {
    this.error = '';
    const email = this.email.trim();
    if (!email || !email.includes('@')) {
      this.error = 'Inserisci un indirizzo email valido';
      return;
    }
    if (!this.password || this.password.length < 8) {
      this.error = 'La password deve contenere almeno 8 caratteri';
      return;
    }
    this.loading = true;

    this.auth.register(email, this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigateByUrl('/login');
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.userMessage || e?.error?.message || e?.error?.error || 'Registrazione fallita';
      },
    });
  }
}
