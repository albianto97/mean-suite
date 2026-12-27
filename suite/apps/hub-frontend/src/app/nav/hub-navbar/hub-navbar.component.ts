import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-hub-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hub-navbar.component.html',
  styleUrls: ['./hub-navbar.component.css'],
})
export class HubNavbarComponent {
  private auth = inject(AuthService);
  get loggedIn() { return this.auth.isLoggedIn(); }
  get isAdmin() { return this.auth.getUser()?.role === 'admin'; }
  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}
