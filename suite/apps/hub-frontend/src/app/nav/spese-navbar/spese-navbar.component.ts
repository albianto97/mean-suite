import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-spese-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './spese-navbar.component.html',
  styleUrls: ['./spese-navbar.component.css'],
})
export class SpeseNavbarComponent {
  private auth = inject(AuthService);
  get loggedIn() { return this.auth.isLoggedIn(); }
  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}
