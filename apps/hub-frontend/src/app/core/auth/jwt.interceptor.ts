import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { TokenStore } from './token-store.service';
import { UserStore } from './user-store.service';
import { catchError, throwError } from 'rxjs';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenStore = inject(TokenStore);
  const userStore = inject(UserStore);
  const router = inject(Router);

  const token = tokenStore.get();

  const isAuthRoute =
      req.url.includes('/api/auth/login') ||
      req.url.includes('/api/auth/register') ||
      req.url.includes('/api/auth/refresh');

  if (!token && !isAuthRoute) {
    tokenStore.clear();
    userStore.clear();
    router.navigateByUrl('/login');
    return next(req);
  }

  const finalReq = token
      ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
      : req;

  return next(finalReq).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401 && !isAuthRoute) {
          tokenStore.clear();
          userStore.clear();
          router.navigateByUrl('/login');
        }

        return throwError(() => err);
      })
  );
};