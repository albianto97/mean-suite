import { Component, Input, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MobileMenuComponent, MobileMenuLink } from '../../mobile-menu/mobile-menu/mobile-menu.component';
import { AuthService } from '../../../core/auth/auth.service';
import { ProjectConfig } from '../../../core/projects/project.config';
import { ThemeService } from '../../../core/preferences/theme.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink, MobileMenuComponent],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css'],
})
export class TopbarComponent {
  private auth = inject(AuthService);
  readonly themeService = inject(ThemeService);

  @Input() title = 'Hub';
  @Input() subtitle = '';
  @Input() links: MobileMenuLink[] = [];
  @Input() project: ProjectConfig | null = null;
  @Input() showAdminLink = false;

  loggedIn = this.auth.isLoggedInSignal;
  isAdmin = this.auth.isAdmin;
  theme = this.themeService.theme;

  private isGlobalRoute(link: MobileMenuLink): boolean {
    return ['/chat', '/notifiche', '/notifications', '/notification'].includes(link.route);
  }

  private isAdminRoute(link: MobileMenuLink): boolean {
    return link.route.startsWith('/admin') || link.label.toLowerCase().includes('admin');
  }

  get visibleLinks(): MobileMenuLink[] {
    return this.links.filter(link => {
      if (this.project && this.isGlobalRoute(link)) return false;
      if (this.isAdminRoute(link) && !this.isAdmin()) return false;
      return true;
    });
  }

  get primaryLinks(): MobileMenuLink[] { return this.visibleLinks.slice(0, 5); }
  get overflowLinks(): MobileMenuLink[] { return this.visibleLinks.slice(5); }
  get hasOverflow(): boolean { return this.overflowLinks.length > 0; }

  toggleTheme(): void { this.themeService.toggle(); }

  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}
