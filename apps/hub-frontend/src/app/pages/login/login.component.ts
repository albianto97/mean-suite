import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/preferences/theme.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly themeService = inject(ThemeService);

  email = '';
  password = '';
  loading = false;
  error = '';

  toggleTheme(): void { this.themeService.toggle(); }

  login() {
    this.error = '';
    const email = this.email.trim();
    if (!email || !email.includes('@')) {
      this.error = 'Inserisci un indirizzo email valido';
      return;
    }
    if (!this.password) {
      this.error = 'Inserisci la password';
      return;
    }
    this.loading = true;
    this.auth.login(email, this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigateByUrl('/');
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.userMessage || e?.error?.message || e?.error?.error || 'Login fallito';
      },
    });
  }
}
