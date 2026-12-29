import {single} from '../../../launch';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import {StatusComponent} from '../../../runtime';
import {Colors, ThemeService } from '../../../core/preferences/theme.service';

export type MobileMenuLink = { label: string; route: string };

@Component({
  selector: 'app-mobile-menu',
  standalone: true,
  imports: [Colors,StatusComponent,CommonModule, RouterLink],
  templateUrl: './mobile-menu.component.html',
  styleUrls: ['./mobile-menu.component.css'],
})
export class MobileMenuComponent {
  readonly single=single;
  general=false;
  private themeService = inject(ThemeService);
  @Input() title = 'Menu';
  @Input() links: MobileMenuLink[] = [];
  @Input() showAdminLink = false;
  @Input() showGlobalLinks = true;
  @Output() logoutClick = new EventEmitter<void>();
  private router = inject(Router);
  theme = this.themeService.theme;
  home(){return this.router.url.split(/[?#]/)[0]==='/';}
  toggleTheme() { this.themeService.toggle(); }
}
