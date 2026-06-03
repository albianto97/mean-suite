import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";

@Component({
  selector: 'app-hub-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './hub-layout.component.html',
  styleUrls: ['./hub-layout.component.css'],
})
export class HubLayoutComponent {
  links = [
    { label: 'Ricerca', route: '/search' },
    { label: 'Assistente', route: '/assistant' },
    { label: 'Notifiche', route: '/notifiche' },
    { label: 'Attività', route: '/activity' },
    { label: 'Chat', route: '/chat' },
    { label: 'Onboarding', route: '/onboarding' },
    { label: 'Admin dashboard', route: '/admin/dashboard' },
  ];
}