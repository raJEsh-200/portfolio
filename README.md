# Rajesh Ghosh: portfolio site

A static site built with Astro and TypeScript, hosted free on GitHub Pages. All text lives in JSON files under `src/data/`. A mistake in those files stops the build and names the file and the field.

## Edit content

| To change | Edit |
|---|---|
| Name, headline, About, research cards, photo | `src/data/profile.json` |
| Jobs and internships | `src/data/experience.json` (dates as `YYYY-MM`) |
| Degrees | `src/data/education.json` |
| Skills | `src/data/skills.json` |
| Certifications, projects, publications | `src/data/certifications.json`, `projects.json`, `publications.json` (empty list = section hidden) |
| GitHub, LinkedIn, Scholar, ORCID links | `src/data/links.json` (empty text = link hidden) |
| CV | put the PDF at `public/cv/Rajesh_Ghosh_CV.pdf` (no phone number or home address) |
| Public email | GitHub repository variable `PUBLIC_CONTACT_EMAIL` (see below) |
| Profile photo | put an image in `public/`, then set `"photo": "/your-file.jpg"` in `profile.json` |

Example certification entry:

```json
{ "name": "Certificate name", "issuer": "Issuer", "date": "2025-03", "expires": null, "url": "https://example.com/verify" }
```

## Run it on your computer

```
npm install
npm run dev          # preview at http://localhost:4321
npm run check        # type and data check
npm run launch-check # lists what still blocks launch
npm run build        # writes the site to dist/
```

For a local preview with your email, copy `.env.example` to `.env` and fill it in. Never commit `.env`.

## Publish on GitHub Pages

1. On GitHub, create a **public** repository named exactly `<your-username>.github.io`.
2. Push this project to its `main` branch.
3. In the repository: Settings, Pages, Build and deployment, Source = **GitHub Actions**.
4. Optional: Settings, Secrets and variables, Actions, Variables tab, add `PUBLIC_CONTACT_EMAIL`. This keeps your email out of the source code. It is still visible on the live page.
5. Push any change to `main`. The workflow in `.github/workflows/deploy.yml` checks, builds and deploys. Your site is at `https://<your-username>.github.io/`.

## Languages

English is live. Chinese, Japanese and Korean are prepared (`src/i18n/config.ts`) but switched off until their text is written and verified. Translated text goes next to the English in the data files, for example `{ "en": "...", "zh": "..." }`. A language is enabled by adding its code to `ENABLED_LOCALES`.
