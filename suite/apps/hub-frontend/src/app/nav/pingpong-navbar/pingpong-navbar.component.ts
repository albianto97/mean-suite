import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-pingpong-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './pingpong-navbar.component.html',
  styleUrls: ['./pingpong-navbar.component.css'],
})
export class PingpongNavbarComponent {
  private auth = inject(AuthService);
  get loggedIn() { return this.auth.isLoggedIn(); }
  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}
