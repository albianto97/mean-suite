import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { ToastService } from '../../ui/toast/toast.service';

export const adminGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);

    const user = auth.getUser();

    if (!user) {
        return router.parseUrl('/login');
    }

    if (user.role === 'admin') {
        return true;
    }

    toast.warning('Non hai i permessi per accedere a questa area.', 'Accesso negato');
    return router.parseUrl('/');
};