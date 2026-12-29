// The browser may offer installation before Angular or the game finishes loading.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  window.albiInstallEvent = event;
  window.dispatchEvent(new Event('albi-install-ready'));
});
window.addEventListener('appinstalled', () => {
  window.albiInstallEvent = undefined;
});
