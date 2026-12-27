import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/preferences/theme.service';

export type MobileMenuLink = { label: string; route: string };

@Component({
  selector: 'app-mobile-menu',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './mobile-menu.component.html',
  styleUrls: ['./mobile-menu.component.css'],
})
export class MobileMenuComponent {
  private themeService = inject(ThemeService);
  @Input() title = 'Menu';
  @Input() links: MobileMenuLink[] = [];
  @Input() showAdminLink = false;
  @Input() showGlobalLinks = true;
  @Output() logoutClick = new EventEmitter<void>();
  open = false;
  theme = this.themeService.theme;
  toggle() { this.open = !this.open; }
  close() { this.open = false; }
  toggleTheme() { this.themeService.toggle(); }
  logout() { this.close(); this.logoutClick.emit(); }
}
