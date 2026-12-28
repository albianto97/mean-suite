import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import {Runtime} from '../../runtime';
import { catchError, retry, throwError, timer, timeout, TimeoutError } from 'rxjs';

const RETRYABLE = new Set([0, 408, 429, 500, 502, 503, 504]);

export const errorRetryInterceptor: HttpInterceptorFn = (req, next) => {
  const runtime=inject(Runtime);
  const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

  return next(req).pipe(
    timeout({first:45000,each:45000}),
    retry({
      count: isWrite ? 0 : 2,
      delay: (error, retryCount) => {
        if (error instanceof HttpErrorResponse && RETRYABLE.has(error.status)) {
          return timer(300 * retryCount);
        }
        throw error;
      },
    }),
    catchError((failure: HttpErrorResponse|TimeoutError) => {
      const error=failure instanceof TimeoutError ? new HttpErrorResponse({status:408,url:req.url}) : failure;
      const unavailable=error.status===0 || error.status===408 || error.status>=500;
      if(unavailable)runtime.failure(error.status,isWrite);
      const message=unavailable
        ? (navigator.onLine?'Il servizio non risponde. Riprova tra poco.':'Sei offline. Controlla la connessione.')
        : error.error?.message || error.error?.error || 'Operazione non riuscita';
      return throwError(() => Object.assign(error,{userMessage:message}));
    }),
  );
};
