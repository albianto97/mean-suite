import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { getProjectByKey } from '../../core/projects/project.config';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Colors, ThemeService } from '../../core/preferences/theme.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [Colors,CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['../access.css'],
})
export class RegisterComponent {
  readonly destination = getProjectByKey(inject(ActivatedRoute).snapshot.queryParamMap.get('app'));
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly themeService = inject(ThemeService);

  revealed = false;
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
        this.router.navigate(['/login'],{queryParams:this.destination ? {app:this.destination.key}:{}});
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.userMessage || e?.error?.message || e?.error?.error || 'Registrazione fallita';
      },
    });
  }
}
