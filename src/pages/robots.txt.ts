import type { APIRoute } from 'astro';
import { IS_PRODUCTION } from '../lib/env';

// Production allows crawling (except the staging copy); every other build blocks it.
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL;
  const root = site ?? new URL('http://localhost:4321');
  const lines = IS_PRODUCTION
    ? [
        'User-agent: *',
        'Allow: /',
        `Disallow: ${new URL(`${base}staging/`, root).pathname}`,
        '',
        `Sitemap: ${new URL(`${base}sitemap-index.xml`, root).href}`,
      ]
    : ['User-agent: *', 'Disallow: /'];
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
