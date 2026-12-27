import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { SocketService } from '../../core/socket/socket.service';
import { MobileMenuLink } from '../../ui/mobile-menu/mobile-menu/mobile-menu.component';
import { getProjectByKey } from '../../core/projects/project.config';
import { UserStore } from '../../core/auth/user-store.service';

@Component({
  selector: 'app-pingpong-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './pingpong-layout.component.html',
  styleUrls: ['./pingpong-layout.component.css'],
})
export class PingpongLayoutComponent implements OnInit, OnDestroy {
  private readonly sockets = inject(SocketService);
  private readonly userStore = inject(UserStore);

  project = getProjectByKey('pingpong')!;

  links: MobileMenuLink[] = [
    { label: 'Dashboard', route: '/pingpong' },
    { label: 'Classifica', route: '/pingpong/ranking' },
    { label: 'Nuova partita', route: '/pingpong/matches/new' },
    { label: 'Storico', route: '/pingpong/matches' },
    { label: 'Tornei', route: '/pingpong/tournaments' },
    { label: 'Doppio', route: '/pingpong/matches/double/new'},
    { label: 'Ranking avanzato', route: '/pingpong/rankings/advanced'},
    { label: 'Statistiche', route: '/pingpong/stats'},
    { label: 'Impostazioni', route: '/pingpong/settings'}
  ];

  get adminLinks(): MobileMenuLink[] {
    return this.userStore.isAdmin()
      ? [{ label: 'Nuovo torneo', route: '/pingpong/admin/tournaments/new' },
          { label: 'Admin', route: '/pingpong/admin'}
        ]
      : [];
  }

  ngOnInit() {
    this.sockets.joinProject('pingpong');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('pingpong');
  }
}
