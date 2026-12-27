import {NgIf} from '@angular/common';
import {GlobalChatComponent} from '../../shared/chat/global-chat.component';
import {NotificationCenterComponent} from '../../shared/notifications/notification-center.component';
import { Component,inject } from '@angular/core';
import { RouterOutlet,Router } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";

@Component({
  selector: 'app-hub-layout',
  standalone: true,
  imports: [NgIf,GlobalChatComponent,NotificationCenterComponent,RouterOutlet, TopbarComponent],
  templateUrl: './hub-layout.component.html',
  styleUrls: ['./hub-layout.component.css'],
})
export class HubLayoutComponent {
  private router = inject(Router);
  home(){return this.router.url.split(/[?#]/)[0]==='/';}
  links = [
    { label: 'Ricerca', route: '/search' },
    { label: 'Assistente', route: '/assistant' },
    { label: 'Calendario', route: '/calendario' },
    { label: 'Amici', route: '/amici' },
    { label: 'Famiglia', route: '/famiglia' },
    { label: 'Sicurezza e dispositivi', route: '/sicurezza' },
    { label: 'Attività', route: '/activity' },
    { label: 'Guida iniziale', route: '/onboarding' },
    { label: 'Admin dashboard', route: '/admin/dashboard' },
  ];
}