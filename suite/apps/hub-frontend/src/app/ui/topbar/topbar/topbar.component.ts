import {AreaNav} from '../../../areas';
import {single} from '../../../launch';
import {Sections} from '../../../sections';
import {BackButton} from '../../back';
import { Component, Input, inject, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MobileMenuComponent, MobileMenuLink } from '../../mobile-menu/mobile-menu/mobile-menu.component';
import { AuthService } from '../../../core/auth/auth.service';
import { ProjectConfig } from '../../../core/projects/project.config';
import { ThemeService } from '../../../core/preferences/theme.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports:[AreaNav,BackButton,CommonModule, MobileMenuComponent],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css'],
})
export class TopbarComponent {
  readonly single=single;
  readonly homeClick=output<void>();
  private sections=inject(Sections);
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
    const links=this.links.filter(link => {
      if(single && link.route!==single.route && !link.route.startsWith(single.route+'/'))return false;
      if (this.project && this.project.key!=='appunti' && this.isGlobalRoute(link)) return false;
      return !(this.isAdminRoute(link) && !this.isAdmin());

    });
    const key=this.project?.key;
    if(!key||key==='spese')return links;
    this.sections.register(key,links);
    return this.sections.ordered(key,links).filter(l=>l.route.endsWith('/settings')||l.route.endsWith('/settings-ui')||this.sections.show(key,l.route));
  }

  logout() {
    this.auth.logout().subscribe({
      next: () => (location.href = '/login'),
      error: () => (location.href = '/login'),
    });
  }
}
