import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import {Runtime} from '../../runtime';
import { Router } from '@angular/router';
import { TokenStore } from './token-store.service';
import { UserStore } from './user-store.service';
import { SessionRefreshService } from './session-refresh.service';
import { catchError, switchMap, throwError } from 'rxjs';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenStore = inject(TokenStore);
  const userStore = inject(UserStore);
  const sessionRefresh = inject(SessionRefreshService);
  const router = inject(Router);

  const runtime=inject(Runtime);
  const token = tokenStore.get();

  const isAuthRoute = /\/api\/auth\/secure\/(options|key-start|key-end|google-start|google-end|otp)$/.test(req.url) ||
      req.url.includes('/api/auth/login') ||
      req.url.includes('/api/auth/register') ||
      req.url.includes('/api/auth/refresh') || req.url.includes('/api/auth/complete-reset') || req.url.includes('/api/auth/request-password-reset');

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
          return sessionRefresh.refreshOnce().pipe(
            catchError((refreshError) => {
              if(refreshError.status===401 || refreshError.status===403){
                tokenStore.clear();
                userStore.clear();
                router.navigateByUrl('/login');
              }else{
                runtime.failure(refreshError.status||0,false);
              }
              return throwError(() => refreshError);
            }),
            switchMap(response => next(req.clone({
              setHeaders: { Authorization: 'Bearer '+response.accessToken },
            })))
          );
        }
        return throwError(() => err);
      })
  );
};
