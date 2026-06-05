import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-regali-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './regali-navbar.component.html',
  styleUrls: ['./regali-navbar.component.css'],
})
export class RegaliNavbarComponent {
  private auth = inject(AuthService);
  get loggedIn() { return this.auth.isLoggedIn(); }
  get isAdmin() { return this.auth.isAdmin(); }
  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}
