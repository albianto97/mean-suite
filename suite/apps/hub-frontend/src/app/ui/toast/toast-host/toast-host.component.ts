import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {ToastService} from "../toast.service";

@Component({
  selector: 'app-toast-host',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast-host.component.html',
  styleUrls: ['./toast-host.component.css'],
})
export class ToastHostComponent {
  toast = inject(ToastService);

  trackById(_: number, t: any) {
    return t.id;
  }
}