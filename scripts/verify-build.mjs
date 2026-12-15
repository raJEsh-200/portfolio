// Smoke checks on the built site (run after `npm run build:ci`). Exits 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';

const env = process.env.PUBLIC_SITE_ENV || 'development';
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = (process.env.SITE_BASE || '/').replace(/\/?$/, '/');
const dist = 'dist';
const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};

const indexPath = path.join(dist, 'index.html');
check(fs.existsSync(indexPath), 'dist/index.html is missing');
const html = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';

check(/<title>[^<]+<\/title>/.test(html), 'page has no <title>');
check((html.match(/<h1[\s>]/g) ?? []).length === 1, 'page must have exactly one <h1>');
check(/<meta name="description" content="[^"]+"/.test(html), 'page has no meta description');

const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
check(Boolean(ld), 'structured data (JSON-LD) is missing');
if (ld) {
  try {
    JSON.parse(ld[1]);
  } catch {
    failures.push('structured data (JSON-LD) is not valid JSON');
  }
}

const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '';
check(canonical.startsWith(new URL(base, site).href), `canonical URL "${canonical}" does not start with ${new URL(base, site).href}`);

const noindex = /<meta name="robots" content="noindex/.test(html);
if (env === 'production') {
  check(!noindex, 'production must not contain a noindex tag');
  check(fs.existsSync(path.join(dist, 'sitemap-index.xml')), 'production must publish sitemap-index.xml');
  check(!/localhost/.test(canonical), 'production canonical URL points at localhost');
} else {
  check(noindex, `${env} builds must contain a noindex tag`);
  check(!fs.existsSync(path.join(dist, 'sitemap-index.xml')), `${env} builds must not publish a sitemap`);
}

// Every local file a link points to (CV, favicon, scripts, styles) must exist in dist.
const refs = [...html.matchAll(/(?:href|src)="([^"#?]+)"/g)].map((m) => m[1]);
for (const ref of refs) {
  if (/^(?:[a-z]+:|\/\/)/i.test(ref) || !ref.startsWith(base)) continue;
  const rel = ref.slice(base.length);
  const target = path.join(dist, rel);
  const ok = fs.existsSync(target) || fs.existsSync(path.join(target, 'index.html'));
  check(ok, `link target missing in build: ${ref}`);
}

const version = path.join(dist, 'version.json');
check(fs.existsSync(version), 'dist/version.json is missing (run npm run build:ci)');
if (fs.existsSync(version)) {
  const v = JSON.parse(fs.readFileSync(version, 'utf8'));
  check(v.environment === env, `version.json says "${v.environment}" but this is a ${env} build`);
}

if (failures.length) {
  console.error('\nBuild verification failed:');
  failures.forEach((f) => console.error(`  - ${f}`));
  process.exit(1);
}
console.log(`Build verification passed (${env}, base ${base}).`);
