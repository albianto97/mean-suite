import { inject } from '@vercel/analytics';
import { environment } from '../environments/environment';
import { PROJECTS } from './core/projects/project.config';

// Report only known sections. Never send room codes, document IDs or URL parameters.
const sections = new Set([
  ...PROJECTS.map(project => project.route),
  '/', '/login', '/register', '/famiglia', '/sicurezza', '/notifiche',
  '/calendario', '/chat', '/search', '/amici', '/assistant', '/activity', '/admin',
]);

export function startAnalytics() {
  if (!environment.production || !document.querySelector('meta[name="albi-socket-origin"]')) return;
  inject({
    framework: 'angular',
    mode: 'production',
    beforeSend(event) {
      const url = new URL(event.url, location.origin);
      const section = '/' + url.pathname.split('/')[1];
      if (url.origin !== location.origin || !sections.has(section)) return null;
      return { ...event, url: url.origin + section };
    },
  });
}
