import '@angular/common/locales/global/it';
import {provideAppInitializer,inject} from "@angular/core";
import {firstValueFrom} from "rxjs";
import {SessionRefreshService} from "./core/auth/session-refresh.service";
import {TokenStore} from "./core/auth/token-store.service";
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { jwtInterceptor } from './core/auth/jwt.interceptor';
import { errorRetryInterceptor } from './core/http/error-retry.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAppInitializer(async()=>{
      const tokens=inject(TokenStore), session=inject(SessionRefreshService);
      if(tokens.get() || location.hash.includes("reset=") || new URLSearchParams(location.search).has("state"))return;
      try{await firstValueFrom(session.refreshOnce())}
      catch(e:any){if(e.status!==401 && e.status!==403)throw e}
    }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor, errorRetryInterceptor])),
  ],
};
