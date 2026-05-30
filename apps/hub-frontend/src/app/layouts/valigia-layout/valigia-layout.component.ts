import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { MobileMenuLink } from '../../ui/mobile-menu/mobile-menu/mobile-menu.component';
import { getProjectByKey } from '../../core/projects/project.config';

@Component({
  selector: 'app-valigia-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './valigia-layout.component.html',
  styleUrls: ['./valigia-layout.component.css'],
})
export class ValigiaLayoutComponent {
  project = getProjectByKey('valigia')!;

  links: MobileMenuLink[] = [
    { label: 'Viaggi', route: '/valigia' },
    { label: 'Nuovo viaggio', route: '/valigia/new' },
  ];
}
