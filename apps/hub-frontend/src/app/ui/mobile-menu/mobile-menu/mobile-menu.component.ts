import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

export type MobileMenuLink = {
  label: string;
  route: string;
};

@Component({
  selector: 'app-mobile-menu',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './mobile-menu.component.html',
  styleUrls: ['./mobile-menu.component.css'],
})
export class MobileMenuComponent {
  @Input() title = 'Menu';
  @Input() links: MobileMenuLink[] = [];
  @Input() showAdminLink = false;

  @Output() logoutClick = new EventEmitter<void>();

  open = false;

  toggle() {
    this.open = !this.open;
  }

  close() {
    this.open = false;
  }

  logout() {
    this.close();
    this.logoutClick.emit();
  }
}