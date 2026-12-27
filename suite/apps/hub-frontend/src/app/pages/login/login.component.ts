import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { getProjectByKey } from '../../core/projects/project.config';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
  readonly destination = getProjectByKey(inject(ActivatedRoute).snapshot.queryParamMap.get('app'));
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly themeService = inject(ThemeService);

  email = '';
  password = '';
  loading = false;
  error = '';
  resetMessage = '';
  resetToken=new URLSearchParams(location.hash.slice(1)).get("reset")||"";
  constructor(){if(this.resetToken)history.replaceState(null,"",location.pathname)}
  change(){this.loading=true;this.auth.completeReset(this.resetToken,this.password).subscribe({next:()=>{this.resetToken=this.password=this.error="";this.loading=false;this.resetMessage="Password aggiornata. Accedi con la nuova password."},error:e=>{this.loading=false;this.error=e.error?.error||"Link non valido"}})}

  toggleTheme(): void { this.themeService.toggle(); }

  requestPasswordReset() {
    this.error = '';
    this.resetMessage = '';
    const email = this.email.trim();
    if (!email || !email.includes('@')) {
      this.error = 'Inserisci la tua email per chiedere il recupero password';
      return;
    }
    this.auth.requestPasswordReset(email).subscribe({
      next: (res) => this.resetMessage = res.message || "Richiesta inviata all'admin.",
      error: (e) => this.error = e?.error?.error || 'Richiesta recupero password fallita',
    });
  }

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
        const app=this.destination;
        const user=this.auth.getUser();
        if(app && (user?.role==='admin'||user?.allowedProjects.includes(app.key))) this.router.navigateByUrl(app.route);
        else this.router.navigate(['/'],{queryParams: app?{app:app.key}: {}});
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.userMessage || e?.error?.message || e?.error?.error || 'Login fallito';
      },
    });
  }
}
