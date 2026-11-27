// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: import.meta.env.SITE_URL || 'https://artina.netlify.app',
  vite: {
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  },
});
