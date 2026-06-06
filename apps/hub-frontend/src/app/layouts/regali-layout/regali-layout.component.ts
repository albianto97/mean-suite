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
      { label: 'Regali', route: '/regali/liste' },
      { label: 'Impostazioni', route: '/regali/settings' },
    ];

    if (this.isAdmin()) {
      baseLinks.push({ label: 'Supervisione', route: '/regali/liste' });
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