// In produzione Express serve anche il frontend. Nessuna credenziale verso domini predefiniti.
export const environment = { production: true, apiBaseUrl: window.location.origin };
