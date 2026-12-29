import {single} from '../../launch';
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { ToastService } from '../../ui/toast/toast.service';

export const projectGuard: CanActivateFn = (route) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);

    const user = auth.getUser();
    if (!user) return router.parseUrl('/login');

    const projectKey = route.routeConfig?.path;
    if (!projectKey) return router.parseUrl(single?'/no-access':'/');

    if (user.role === 'admin') return true;

    const allowed = user.allowedProjects || [];
    if (allowed.includes(projectKey)) return true;

    toast.warning(`Non sei autorizzato al progetto: ${projectKey}`, 'Accesso negato');
    return router.parseUrl(single?'/no-access':'/');
};