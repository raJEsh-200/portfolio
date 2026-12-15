import fs from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import profileJson from '../data/profile.json';
import experienceJson from '../data/experience.json';
import educationJson from '../data/education.json';
import skillsJson from '../data/skills.json';
import certificationsJson from '../data/certifications.json';
import projectsJson from '../data/projects.json';
import publicationsJson from '../data/publications.json';
import linksJson from '../data/links.json';
import {
  Certifications,
  Education,
  Experience,
  Links,
  Profile,
  Projects,
  Publications,
  Skills,
} from './schema';
import { DEFAULT_LOCALE, HTML_LANG, type Locale } from '../i18n/config';
import uiEn from '../i18n/ui.en.json';

// Validate a data file. A mistake stops the build and names the file and field.
function load<T extends z.ZodType>(file: string, schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const lines = result.error.issues.map(
      (i) => `  - ${i.path.length ? i.path.join('.') : '(whole file)'}: ${i.message}`,
    );
    throw new Error(`Invalid content in src/data/${file}\n${lines.join('\n')}`);
  }
  return result.data;
}

export const profile = load('profile.json', Profile, profileJson);
export const experience = load('experience.json', Experience, experienceJson);
export const education = load('education.json', Education, educationJson);
export const skills = load('skills.json', Skills, skillsJson);
export const certifications = load('certifications.json', Certifications, certificationsJson);
export const projects = load('projects.json', Projects, projectsJson);
export const publications = load('publications.json', Publications, publicationsJson);
export const links = load('links.json', Links, linksJson);

// The public email comes from the build environment (a GitHub repository
// variable in production), not from the source code.
const rawEmail = (import.meta.env.PUBLIC_CONTACT_EMAIL ?? '').trim();
export const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : '';
if (rawEmail && !email) {
  console.warn('PUBLIC_CONTACT_EMAIL is set but does not look like an email address; ignoring it.');
}

// The CV button appears only when the PDF exists in public/.
export const hasCv = fs.existsSync(path.resolve('public', links.cvFile));

type L10n = { en: string } & Partial<Record<Locale, string>>;

export function loc(value: L10n, locale: Locale): string {
  const text = value[locale];
  if (text) return text;
  if (locale !== DEFAULT_LOCALE) {
    console.warn(`Missing "${locale}" translation for: ${value.en.slice(0, 50)}`);
  }
  return value.en;
}

export function formatMonth(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(HTML_LANG[locale], {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}-01T00:00:00Z`));
}

// UI strings. Other languages are merged over English once their files exist.
export function ui(_locale: Locale) {
  return uiEn;
}
