import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { SocketService } from '../../core/socket/socket.service';
import { MobileMenuLink } from '../../ui/mobile-menu/mobile-menu/mobile-menu.component';
import { getProjectByKey } from '../../core/projects/project.config';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-regali-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './regali-layout.component.html',
  styleUrls: ['./regali-layout.component.css'],
})
export class RegaliLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);
  private auth = inject(AuthService);

  project = getProjectByKey('regali')!;
  isAdmin = this.auth.isAdmin;

  links = computed<MobileMenuLink[]>(() => {
    const baseLinks: MobileMenuLink[] = [
      { label: 'Secret Santa', route: '/regali/secret-santa' },
      { label: 'Eventi', route: '/regali/eventi' },
      { label: 'Mia lista', route: '/regali/mia-lista' },
      { label: 'Lista di altri', route: '/regali/liste' },
      { label: 'Prenotazioni', route: '/regali/prenotazioni' },
      { label: 'Impostazioni', route: '/regali/settings' },
    ];

    if (this.isAdmin()) {
      return baseLinks.filter((link) => link.route !== '/regali/mia-lista' && link.route !== '/regali/prenotazioni');
    }

    return baseLinks;
  });

  ngOnInit(): void {
    this.sockets.joinProject('regali');
  }

  ngOnDestroy(): void {
    this.sockets.leaveProject('regali');
  }
}