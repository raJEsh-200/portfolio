// Adds a strict Content-Security-Policy to every built page (staging and production builds).
//
// GitHub Pages cannot send security headers, so the policy is delivered in a <meta> tag.
// Inline scripts are allowed only by their SHA-256 hash. Same-origin external scripts remain
// allowed because Astro emits its scripts as local files; this policy is not a source-hiding tool.
//
// If you ever add an external script, font or image host, add it to POLICY below.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const env = process.env.PUBLIC_SITE_ENV || 'development';
if (env === 'development') {
  console.log('CSP: skipped for development builds.');
  process.exit(0);
}

const dist = 'dist';

export const inlineScripts = (html) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attrs]) => !/\bsrc=/.test(attrs))
    .filter(([, attrs]) => {
      const type = attrs.match(/\btype="([^"]*)"/)?.[1];
      return !type || type === 'module' || type === 'text/javascript';
    })
    .map(([, , body]) => body);

export const hashOf = (body) => `'sha256-${crypto.createHash('sha256').update(body, 'utf8').digest('base64')}'`;

const POLICY = (hashes) =>
  [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : entry.name.endsWith('.html') ? [full] : [];
  });

let pages = 0;
for (const file of walk(dist)) {
  let html = fs.readFileSync(file, 'utf8');
  if (/http-equiv="content-security-policy"/i.test(html)) continue;
  const hashes = [...new Set(inlineScripts(html).map(hashOf))];
  const meta = `<meta http-equiv="content-security-policy" content="${POLICY(hashes)}">`;
  const charset = html.match(/<meta charset="[^"]*">/i);
  if (charset) html = html.replace(charset[0], `${charset[0]}${meta}`);
  else html = html.replace(/<head[^>]*>/i, (m) => `${m}${meta}`);
  fs.writeFileSync(file, html);
  pages++;
}
console.log(`CSP: added to ${pages} page(s) (${env}).`);
