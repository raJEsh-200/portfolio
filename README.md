# Rajesh Ghosh: portfolio site

A fast, accessible personal site built with [Astro](https://astro.build) and TypeScript, hosted free on GitHub Pages. All content lives in JSON files. Changes move through a protected pipeline (feature, development, staging, main) with automatic checks, a staging copy for QA, and an approval-gated production deploy with one-step rollback.

- **Live site:** `https://<username>.github.io/`
- **Staging site:** `https://<username>.github.io/staging/` (hidden from search engines)
- **Deployment, branching and rollback guide:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

---

## Contents

1. [What the site includes](#what-the-site-includes)
2. [Quick start](#quick-start)
3. [Editing content](#editing-content)
4. [Project structure](#project-structure)
5. [Scripts](#scripts)
6. [Configuration](#configuration)
7. [Environments and CI/CD](#environments-and-cicd)
8. [Branching in one minute](#branching-in-one-minute)
9. [Rollback in one minute](#rollback-in-one-minute)
10. [Design, accessibility and privacy](#design-accessibility-and-privacy)
11. [Security and hardening](#security-and-hardening)
12. [Languages](#languages)
13. [Launch checklist](#launch-checklist)
14. [Troubleshooting](#troubleshooting)

---

## What the site includes

- Sections: Hero, About, Research, Experience (with skills), Projects, Education, Certifications, Contact. **Empty sections and empty links are hidden automatically**, so nothing unfinished is ever shown.
- **Sticky header** with a sliding underline that follows the section you are reading. On phones (820px and below) it becomes a **floating vertical menu** with focus handling, Escape to close, and a dimmed background.
- **Theme switch** (sun/moon, proper `role="switch"`). Follows the device by default and remembers the visitor's choice.
- **Floating buttons:** back to top, and a *Download CV* button that appears when the hero's own button scrolls out of view.
- **Time zones card** (footer): the visitor's time next to IST, with up to two more zones chosen from a searchable picker (popover on desktop, bottom sheet on phones). Hover or use the arrow keys on the bars to compare any time of day; a dashed box marks the best shared working hours. 12/24-hour toggle, which also changes the "working hours" wording.
- **SEO:** page title and description, canonical URL, Open Graph tags, structured data (`Person`), sitemap and `robots.txt` (production only).
- **No cookies, no analytics, no third-party requests.** Fonts are self-hosted.
- **Browser hardening:** a strict Content-Security-Policy on staging and production, no source maps, and a light production-only DevTools deterrent. See [Security and hardening](#security-and-hardening) for what this does and does not do.

## Quick start

Requirements: Node.js 20 or newer (22 recommended).

```bash
npm install
npm run dev            # http://localhost:4321
```

Optional: copy `.env.example` to `.env` to preview with your email. Never commit `.env`.

## Editing content

Everything the visitor reads comes from `src/data/*.json`. The build checks every file; a mistake stops the build and names the file and the field.

| To change | Edit |
|---|---|
| Name, headline, About, research cards, photo, contact sentence | `src/data/profile.json` |
| Jobs and internships (dates as `YYYY-MM`, `null` end = present) | `src/data/experience.json` |
| Degrees | `src/data/education.json` |
| Skills | `src/data/skills.json` |
| Certifications, projects, publications (empty list `[]` hides the section) | `src/data/certifications.json`, `projects.json`, `publications.json` |
| GitHub, LinkedIn, Scholar, ORCID (empty `""` hides the link) | `src/data/links.json` |
| CV | put the PDF at `public/cv/Rajesh_Ghosh_CV.pdf` (public-safe: no phone number or home address) |
| Public email | GitHub repository variable `PUBLIC_CONTACT_EMAIL` (locally: `.env`) |
| Profile photo | add the image under `public/`, then set `"photo": "photo.jpg"` in `profile.json` |
| Button and label text | `src/i18n/ui.en.json` |
| Colours and spacing | the tokens at the top of `src/styles/global.css` |

Example certification:

```json
{ "name": "Certificate name", "issuer": "Issuer", "date": "2025-03", "expires": null, "url": "https://example.com/verify" }
```

Text that can be translated is written as `{ "en": "...", "zh": "..." }`. Names, organisations, paper titles and skills stay as plain English strings.

Check your work: `npm run check`, then `npm run launch-check` to list what still blocks launch.

## Project structure

```
src/
  data/            content (JSON)
  i18n/            config.ts (languages on or off), ui.en.json (labels)
  lib/             schema.ts (content rules), data.ts (loader), env.ts (environment, base path)
  components/      Page.astro (all sections), SiteScripts.astro (menu, theme, scroll, buttons),
                   TwoClocks.astro (time zones card), Guard.astro (production-only DevTools deterrent)
  layouts/         Layout.astro (head, SEO, theme bootstrap)
  pages/           index.astro, [lang]/index.astro, robots.txt.ts
  styles/          global.css (design tokens and all styles)
public/            cv/, favicon.svg
scripts/           launch-check.mjs, write-version.mjs, add-csp.mjs, verify-build.mjs, publish-to-pages-branch.sh
docs/              DEPLOYMENT.md
.github/           workflows/, dependabot.yml, pull request templates
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local preview with live reload |
| `npm run check` | Type check and content validation |
| `npm run build` | Build to `dist/` |
| `npm run build:ci` | Build, add the Content-Security-Policy (staging and production), write `dist/version.json` (what CI runs) |
| `npm run verify` | Smoke tests on `dist/` (title, one `<h1>`, structured data, canonical URL, links exist, noindex rules, policy and guard checks) |
| `npm run launch-check` | Lists launch blockers (CV, contact link) and optional gaps |
| `npm run preview` | Serve `dist/` locally (needs the same env vars as the build, see below) |

## Configuration

| Variable | Where it comes from | Meaning |
|---|---|---|
| `PUBLIC_SITE_ENV` | workflows (`.env` locally) | `production`, `staging` or `development`. Non-production builds get `noindex`, a visible badge and a blocking `robots.txt`; only production publishes a sitemap and includes the DevTools deterrent. Staging and production get the Content-Security-Policy. |
| `SITE_URL` | workflows | `https://<username>.github.io` |
| `SITE_BASE` | workflows | `/` for production, `/staging/` for staging |
| `PUBLIC_CONTACT_EMAIL` | repository variable | The public email. It is on the page, so treat it as public. |

There are no secrets in the site. The deploy uses GitHub's built-in token. An optional `SYNC_TOKEN` secret only helps the sync-back pull requests start CI automatically.

## Environments and CI/CD

| | development | staging | production |
|---|---|---|---|
| Branch | `development` | `staging` | `main` |
| Address | n/a (CI only) | `https://<username>.github.io/staging/` | `https://<username>.github.io/` |
| Trigger | pull requests and pushes run **CI** | push runs **Deploy staging** | push runs **Deploy production** |
| Gate | required checks | required checks | required checks **and** an approval click |
| Search engines | n/a | blocked | allowed |

| Workflow | File | Purpose |
|---|---|---|
| CI | `.github/workflows/ci.yml` | Branch-flow rule, type check, three verified builds, dependency audit |
| Deploy staging | `.github/workflows/deploy-staging.yml` | Build, verify, publish to `gh-pages/staging/`, confirm it is live |
| Deploy production | `.github/workflows/deploy-production.yml` | Same for the root of `gh-pages`, plus approval, launch gate and a `prod-...` release tag. Also the **rollback** entry point |
| Shared pipeline | `.github/workflows/_deploy.yml` | The build-then-publish steps both deploys use |
| Sync main back | `.github/workflows/sync-back.yml` | Opens `main` to `staging` and `main` to `development` pull requests after a release |

Every deployed site contains `/version.json` (commit, environment, build time, run link). Open it to see exactly what is live.

First-time GitHub setup (environments, protections, Pages) is a step-by-step list in [docs/DEPLOYMENT.md, section 2](docs/DEPLOYMENT.md#2-one-time-setup).

## Branching in one minute

```
feature/xyz ──▶ development ──▶ staging ──▶ main
  squash         merge commit    merge commit
```

- Start from `development`: `git switch -c feature/<topic> origin/development`.
- Pull request into `development` (squash). Promote with pull requests `development` to `staging`, then `staging` to `main` (merge commits).
- Urgent live fix: `hotfix/<topic>` from `main`, pull request into `main`, then merge the sync-back pull requests.
- Nobody pushes directly to the three long-lived branches. The *Branch flow* check enforces the allowed combinations.

Details, commands and merge-method table: [docs/DEPLOYMENT.md, sections 3 to 6](docs/DEPLOYMENT.md#3-branch-model-and-merge-rules).

## Rollback in one minute

1. Find the last good release: `git tag --list 'prod-*' --sort=-creatordate | head -5`.
2. **Actions > Deploy production > Run workflow**, *Use workflow from:* `main`, *ref:* that tag, add a reason.
3. Approve the deployment, then check `https://<username>.github.io/version.json`.

If that is not possible, revert the last commit on the `gh-pages` branch for an instant restore. Both methods and the follow-up checklist are in [docs/DEPLOYMENT.md, section 7](docs/DEPLOYMENT.md#7-rollback-strategy).

## Design, accessibility and privacy

- **Design D:** green palette, sectioned layout, dark and light themes (tokens in `global.css`). Latin fonts (Space Grotesk, Figtree) are self-hosted; Chinese, Japanese and Korean pages will use each device's own fonts.
- **Accessibility target: WCAG 2.2 AA.** Semantic landmarks, skip link, visible focus, 44px touch targets, `aria-current` on the active section, `aria-expanded` on the menu, listbox/combobox pattern in the time zone picker, a slider pattern on the time bars, and `prefers-reduced-motion` support.
- **Privacy:** no cookies, no analytics, no third-party requests. The time zone card reads the visitor's time zone locally in their browser and sends nothing. The browser stores only three optional preferences in `localStorage`: `theme`, `portfolio.clock.zones` and `portfolio.clock.h12`.
- **Environment badge:** staging and development builds show a small "build, not the live site" badge so they cannot be mistaken for production.

## Security and hardening

A public website must send its HTML, CSS and JavaScript to each visitor. **It is not possible to prevent visitors from viewing or downloading the site's source**, including on production. The browser menu, `view-source:` and tools like `curl` always work. The site holds no secrets, and the only contact detail on it is one you chose to publish.

What is in place:

- **Content-Security-Policy** (staging and production): limits resource origins and requires recorded hashes for inline scripts. Same-origin external scripts are allowed. This reduces some injection risks but does not hide source or block every injected script. Added by `scripts/add-csp.mjs`, checked across built HTML pages by `npm run verify`.
- **No source maps**, minified code.
- **DevTools deterrent** (production only, `src/components/Guard.astro`): blocks right-click (except in text fields) and F12, Ctrl+Shift+I/J/C/K, Ctrl+U, Cmd+Option+I/J/C/U. It keeps text selection, copying, keyboard and screen-reader use working and never loops `debugger`. It stops casual attempts only.
- **Debugging production issues:** use the staging site or `npm run dev`; neither has the deterrent.
- **Adding an external script, font or image host:** allow it in `POLICY` inside `scripts/add-csp.mjs`, then test on staging. More detail in [docs/DEPLOYMENT.md, section 9.1](docs/DEPLOYMENT.md#91-browser-hardening-on-production).

## Languages

English is live. Simplified Chinese (`zh`), Japanese (`ja`) and Korean (`ko`) are prepared but switched off in `src/i18n/config.ts` until their text has been written, back-translated and reviewed by a native reader. Add a language code to `ENABLED_LOCALES` to switch it on; translated strings go beside the English ones in the data files.

## Launch checklist

- [ ] `public/cv/Rajesh_Ghosh_CV.pdf` added (no phone number or home address)
- [ ] At least one contact link: `PUBLIC_CONTACT_EMAIL` variable and/or LinkedIn or GitHub in `src/data/links.json`
- [ ] About text and research cards approved
- [ ] GitHub setup from [docs/DEPLOYMENT.md section 2](docs/DEPLOYMENT.md#2-one-time-setup) finished (environments, protections, Pages source `gh-pages`)
- [ ] First release: `development` to `staging`, QA on `/staging/`, then `staging` to `main` and approve
- [ ] `https://<username>.github.io/version.json` reports the released commit

## Troubleshooting

| Problem | Fix |
|---|---|
| Build fails with `Invalid content in src/data/...` | Fix the field named in the message |
| `npm run preview` shows a blank or 404 page for staging | Run it with the same `PUBLIC_SITE_ENV`, `SITE_URL` and `SITE_BASE` as the build |
| Buttons or sections you expect are missing | They are hidden until their data exists: CV file, links, certifications |
| A deploy is green but the site looks old | Pages caches for up to ~10 minutes; open a private window and check `version.json` |
| Anything about deploys, permissions or rollback | [docs/DEPLOYMENT.md, section 10](docs/DEPLOYMENT.md#10-troubleshooting) |
