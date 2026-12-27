import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { SocketService } from '../../core/socket/socket.service';
import { MobileMenuLink } from '../../ui/mobile-menu/mobile-menu/mobile-menu.component';
import { getProjectByKey } from '../../core/projects/project.config';

@Component({
  selector: 'app-spese-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './spese-layout.component.html',
  styleUrls: ['./spese-layout.component.css'],
})
export class SpeseLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);
  project = getProjectByKey('spese')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/spese' },
    { label: 'Conti e investimenti', route: '/spese/conti' },
    { label: 'Dashboard', route: '/spese/dashboard' },
    { label: 'Movimenti', route: '/spese/movimenti' },
    { label: 'Aggiungi', route: '/spese/movimenti/new' },
    { label: 'Riepilogo', route: '/spese/summary' },
    { label: 'Analisi', route: '/spese/analysis' },
    { label: 'Budget', route: '/spese/budget' },
    { label: 'Ricorrenti', route: '/spese/ricorrenti' },
    { label: 'Legenda', route: '/spese/legenda' },
    { label: 'Impostazioni', route: '/spese/settings' },
  ];

  ngOnInit() { this.sockets.joinProject('spese'); }
  ngOnDestroy() { this.sockets.leaveProject('spese'); }
}
