export const environment = {
  production: true,
  apiBaseUrl: window.location.origin,
  socketBaseUrl: document.querySelector<HTMLMetaElement>('meta[name="albi-socket-origin"]')?.content
    || window.location.origin,
};
