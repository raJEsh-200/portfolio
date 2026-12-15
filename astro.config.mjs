// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set by the CI/CD workflows (see docs/DEPLOYMENT.md). Local defaults are safe for development.
//   PUBLIC_SITE_ENV  production | staging | development
//   SITE_URL         https://<username>.github.io
//   SITE_BASE        /  (production)  or  /staging/  (staging)
const env = process.env.PUBLIC_SITE_ENV || 'development';
const site = process.env.SITE_URL || 'http://localhost:4321';
const rawBase = process.env.SITE_BASE || '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  // Only the production site publishes a sitemap.
  integrations: env === 'production' ? [sitemap()] : [],
  build: { format: 'directory' },
});
