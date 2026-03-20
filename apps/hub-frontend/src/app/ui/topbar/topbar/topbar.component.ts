import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {MobileMenuComponent, MobileMenuLink} from "../../mobile-menu/mobile-menu/mobile-menu.component";
import {AuthService} from "../../../core/auth/auth.service";
import {ProjectConfig} from "../../../core/projects/project.config";

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink, MobileMenuComponent],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css'],
})
export class TopbarComponent {
  private auth = inject(AuthService);

  @Input() title = 'Hub';
  @Input() subtitle = '';
  @Input() links: MobileMenuLink[] = [];
  @Input() project: ProjectConfig | null = null;
  @Input() showAdminLink = false;

  get loggedIn() {
    return this.auth.isLoggedIn();
  }

  get isAdmin() {
    return this.auth.getUser()?.role === 'admin';
  }

  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}