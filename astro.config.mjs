// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL is set by the deploy workflow (https://<username>.github.io).
const site = process.env.SITE_URL || 'http://localhost:4321';

export default defineConfig({
  site,
  base: '/',
  trailingSlash: 'always',
  integrations: [sitemap()],
  build: { format: 'directory' },
});
