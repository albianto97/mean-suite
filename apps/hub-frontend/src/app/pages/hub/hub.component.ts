import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-hub',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.css'],
})
export class HubComponent {
  private auth = inject(AuthService);

  can(projectKey: string): boolean {
    const u = this.auth.getUser();
    if (!u) return false;
    if (u.role === 'admin') return true;
    return (u.allowedProjects || []).includes(projectKey);
  }

  get isAdmin(): boolean {
    return this.auth.getUser()?.role === 'admin';
  }
}
