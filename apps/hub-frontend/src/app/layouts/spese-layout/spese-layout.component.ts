import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SpeseNavbarComponent } from '../../nav/spese-navbar/spese-navbar.component';

@Component({
  selector: 'app-spese-layout',
  standalone: true,
  imports: [RouterOutlet, SpeseNavbarComponent],
  templateUrl: './spese-layout.component.html',
  styleUrls: ['./spese-layout.component.css'],
})
export class SpeseLayoutComponent {}
