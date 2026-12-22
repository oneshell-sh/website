import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'oneshell-sh',
    compatibilityDate: '2026-12-01',
    assets: {
      htmlHandling: 'drop-trailing-slash',
      notFoundHandling: '404-page',
    },
    domains: ['oneshell.sh'],
  },
});
