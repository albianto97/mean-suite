const value = process.env.ALBI_API_URL?.trim();
if (!value || !/^https:\/\/[a-z0-9.-]+\/?$/i.test(value)) {
  throw Error('Imposta ALBI_API_URL con il solo dominio HTTPS di Render, senza /api');
}
const api = new URL(value).origin;

export const config = {
  installCommand: 'npm ci',
  buildCommand: 'npm run build -- --configuration production && node prepare-vercel.mjs',
  outputDirectory: 'dist/vercel',
  rewrites: [
    { source: '/api/:path*', destination: api + '/api/:path*' },
    { source: '/health', destination: api + '/health' },
    { source: '/(.*)', destination: '/index.html' },
  ],
};
