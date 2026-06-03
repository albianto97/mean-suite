import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, retry, throwError, timer } from 'rxjs';

const RETRYABLE = new Set([0, 408, 429, 500, 502, 503, 504]);

export const errorRetryInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

  return next(req).pipe(
    retry({
      count: isWrite ? 0 : 2,
      delay: (error, retryCount) => {
        if (error instanceof HttpErrorResponse && RETRYABLE.has(error.status)) {
          return timer(300 * retryCount);
        }
        throw error;
      },
    }),
    catchError((error: HttpErrorResponse) => {
      const message = error.error?.message || error.error?.error || 'Errore imprevisto';
      if (error.status >= 500 || error.status === 0) {
        router.navigate(['/errore'], { state: { message, status: error.status } });
      }
      return throwError(() => ({ ...error, userMessage: message }));
    }),
  );
};
