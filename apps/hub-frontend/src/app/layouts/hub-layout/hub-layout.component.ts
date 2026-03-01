import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HubNavbarComponent } from '../../nav/hub-navbar/hub-navbar.component';

@Component({
  selector: 'app-hub-layout',
  standalone: true,
  imports: [RouterOutlet, HubNavbarComponent],
  templateUrl: './hub-layout.component.html',
  styleUrls: ['./hub-layout.component.css'],
})
export class HubLayoutComponent {}
