import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  confirm(message = 'Confermi l\'operazione?'): boolean {
    return window.confirm(message);
  }
}
