export const environment = {
  production: false,
  apiBaseUrl: location.hostname==='127.0.0.1'?'http://127.0.0.1:8080':'http://localhost:8080',
  socketBaseUrl: 'http://localhost:8080',
};
