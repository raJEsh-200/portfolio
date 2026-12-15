// Build-time environment helpers. The values come from the CI/CD workflows.
export type SiteEnv = 'production' | 'staging' | 'development';

const raw = String(import.meta.env.PUBLIC_SITE_ENV ?? 'development');
export const SITE_ENV: SiteEnv = raw === 'production' || raw === 'staging' ? raw : 'development';
export const IS_PRODUCTION = SITE_ENV === 'production';

// Prefix a path with the site's base path (/ on production, /staging/ on staging).
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
