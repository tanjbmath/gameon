import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => ({
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      input: {
        settlement: fileURLToPath(new URL('./index.html', import.meta.url)),
        visit: fileURLToPath(new URL('./visit.html', import.meta.url)),
        family: fileURLToPath(new URL('./family.html', import.meta.url)),
        legacyRedirect: fileURLToPath(new URL('./expedition.html', import.meta.url)),
        ...(mode === 'roadworks-preview' && {
          roadworksPreview: fileURLToPath(new URL('./preview/roadworks/index.html', import.meta.url)),
        }),
        ...(mode === 'modern-preview' && {
          modernPreview: fileURLToPath(new URL('./preview/modern/index.html', import.meta.url)),
        }),
        ...(mode === 'incidents-preview' && {
          incidentsPreview: fileURLToPath(new URL('./preview/incidents/index.html', import.meta.url)),
        }),
        ...(mode === 'industrial-preview' && {
          industrialPreview: fileURLToPath(new URL('./preview/industrial/index.html', import.meta.url)),
        }),
      },
    },
  },
}));
