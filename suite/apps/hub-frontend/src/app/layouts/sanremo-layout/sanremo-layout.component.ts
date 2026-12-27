import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { SocketService } from '../../core/socket/socket.service';
import { MobileMenuLink } from '../../ui/mobile-menu/mobile-menu/mobile-menu.component';
import { getProjectByKey } from '../../core/projects/project.config';
import { UserStore } from '../../core/auth/user-store.service';

@Component({
  selector: 'app-sanremo-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './sanremo-layout.component.html',
  styleUrls: ['./sanremo-layout.component.css'],
})
export class SanremoLayoutComponent implements OnInit, OnDestroy {
  private readonly sockets = inject(SocketService);
  private readonly userStore = inject(UserStore);

  project = getProjectByKey('sanremo')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/sanremo' },
    { label: 'Dashboard', route: '/sanremo/dashboard' },
    { label: 'Serate', route: '/sanremo/serate/1' },
    { label: 'Classifiche', route: '/sanremo/classifiche' },
    { label: 'Previsioni', route: '/sanremo/previsioni' },
    { label: 'Dashboard+', route: '/sanremo/dashboard-advanced' },
    { label: 'Classifiche+', route: '/sanremo/classifiche-advanced' },
    { label: 'Social', route: '/sanremo/social' },
    { label: 'Impostazioni', route: '/sanremo/settings' },
  ];

  get adminLinks(): MobileMenuLink[] {
    return this.userStore.isAdmin()
      ? [
          { label: 'Admin', route: '/sanremo/admin' },
          { label: 'Edizioni', route: '/sanremo/admin/edizioni' },
          { label: 'Snapshot', route: '/sanremo/admin/classifiche' },
        ]
      : [];
  }

  ngOnInit(): void {
    this.sockets.joinProject('sanremo');
  }

  ngOnDestroy(): void {
    this.sockets.leaveProject('sanremo');
  }
}
