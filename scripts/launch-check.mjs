// Run with: npm run launch-check
// Lists what still blocks launch and what is optional. Exits with an error code if a blocker remains.
import fs from 'node:fs';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const links = read('links.json');
const profile = read('profile.json');
const certs = read('certifications.json');
const projects = read('projects.json');
const pubs = read('publications.json');

const cv = new URL(`../public/${links.cvFile}`, import.meta.url);
const email = (process.env.PUBLIC_CONTACT_EMAIL ?? '').trim();
const contactFilled = Boolean(email || links.github || links.linkedin || links.scholar || links.orcid);

const blockers = [];
const optional = [];

if (!fs.existsSync(cv)) blockers.push(`CV PDF missing: put it at public/${links.cvFile}`);
if (!contactFilled) blockers.push('No contact link: set PUBLIC_CONTACT_EMAIL or fill LinkedIn/GitHub in src/data/links.json');
if (!links.github) optional.push('GitHub link is empty (hidden on the site)');
if (!links.linkedin) optional.push('LinkedIn link is empty (hidden on the site)');
if (!links.scholar) optional.push('Google Scholar link is empty (hidden on the site)');
if (!links.orcid) optional.push('ORCID link is empty (hidden on the site)');
if (!profile.photo) optional.push('No profile photo (the RG monogram is shown)');
if (!certs.length) optional.push('No certifications (section hidden)');
if (!projects.length) optional.push('No projects (section hidden)');
if (!pubs.length) optional.push('No publications (list hidden)');

console.log('\nLaunch blockers:');
console.log(blockers.length ? blockers.map((b) => `  [ ] ${b}`).join('\n') : '  none');
console.log('\nOptional, can follow after launch:');
console.log(optional.length ? optional.map((o) => `  - ${o}`).join('\n') : '  none');
console.log('\nAlso needed before the live address works: create the GitHub repository <username>.github.io (see README).\n');
process.exit(blockers.length ? 1 : 0);
