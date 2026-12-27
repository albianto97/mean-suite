import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { SocketService } from '../../core/socket/socket.service';
import { getProjectByKey } from '../../core/projects/project.config';

@Component({
  selector: 'app-tombola-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './tombola-layout.component.html',
  styleUrls: ['./tombola-layout.component.css']
})
export class TombolaLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);
  project = getProjectByKey('tombola')!;
  links = [
    { label: 'Partita', route: '/tombola' },
    { label: 'Impostazioni', route: '/tombola/settings' },
  ];
  ngOnInit(): void { this.sockets.joinProject('tombola'); }
  ngOnDestroy(): void { this.sockets.leaveProject('tombola'); }
}
