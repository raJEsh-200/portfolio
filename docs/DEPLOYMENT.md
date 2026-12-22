# Deployment, branching and rollback guide

This guide covers everything about getting changes from your laptop to the live site, safely, and getting back if something goes wrong. It assumes the site is hosted on GitHub Pages and that the repository is named `<username>.github.io`.

**Contents**

1. [At a glance](#1-at-a-glance)
2. [One-time setup](#2-one-time-setup)
3. [Branch model and merge rules](#3-branch-model-and-merge-rules)
4. [Daily workflow: building a change](#4-daily-workflow-building-a-change)
5. [Releasing: development, staging, production](#5-releasing-development-staging-production)
6. [Hotfixes](#6-hotfixes)
7. [Rollback strategy](#7-rollback-strategy)
8. [How the CI/CD works (reference)](#8-how-the-cicd-works-reference)
9. [Security notes](#9-security-notes)
10. [Troubleshooting](#10-troubleshooting)
11. [Checklists and cheat sheet](#11-checklists-and-cheat-sheet)
12. [FAQ](#12-faq)

---

## 1. At a glance

```
feature/xyz ──PR (squash)──▶ development ──PR (merge commit)──▶ staging ──PR (merge commit)──▶ main
                                  │                                 │                            │
                              CI checks                       auto-deploy                  approval, then
                            (no deploy)                         STAGING                    deploy PRODUCTION
                                                         .../staging/ (noindex)                .../
```

| | development | staging | main (production) |
|---|---|---|---|
| Purpose | Integration of finished features | Release candidate; final QA | What visitors see |
| Site address | none (CI only) | `https://<username>.github.io/staging/` | `https://<username>.github.io/` |
| Deploys when | never | every push to `staging` | every push to `main`, after approval |
| Indexed by search engines | n/a | No (`noindex`, blocked in `robots.txt`, "STAGING" badge on the page) | Yes (sitemap, canonical URL) |
| Merge into it from | `feature/*`, `fix/*`, `chore/*`, `docs/*` and similar | `development` only | `staging` only (or `hotfix/*`) |
| Merge method | **Squash and merge** | **Create a merge commit** | **Create a merge commit** |
| Workflow | `CI` | `Deploy staging` | `Deploy production` |

Three rules cover most situations:

1. **Never push directly to `development`, `staging` or `main`.** Everything goes through a pull request.
2. **Code only moves forward:** feature, then development, then staging, then main. The branch rules are enforced automatically by a CI check named *Branch flow*.
3. **Production always deploys code that has already been on staging**, and never without an approval click.

---

## 2. One-time setup

Do this once, in order. It takes about 20 minutes.

### 2.1 Create the repository and the three branches

1. On GitHub, create a **public** repository named exactly `<username>.github.io`. (GitHub Pages on a free account needs a public repository.) Do not add a README or licence; the project already has them.
2. In the project folder:

   ```bash
   git init -b main
   git add .
   git commit -m "chore: initial site"
   git remote add origin git@github.com:<username>/<username>.github.io.git
   git push -u origin main

   # create the other two long-lived branches from the same commit
   git branch staging
   git branch development
   git push -u origin staging development
   ```

3. On GitHub: **Settings > General > Default branch**, switch to `development`. (New pull requests then target `development` by default.)

> The first push to `main` starts the *Deploy production* workflow. It will fail the launch gate until a CV and a contact link exist, or wait for approval later in this setup. That is expected. You can cancel the run.

### 2.2 GitHub Actions permissions

**Settings > Actions > General**

| Setting | Value |
|---|---|
| Actions permissions | Allow all actions and reusable workflows |
| Workflow permissions | **Read and write permissions** (the deploy job pushes to `gh-pages` and creates release tags) |
| Allow GitHub Actions to create and approve pull requests | **Checked** (the sync-back workflow opens pull requests) |

### 2.3 Environments

**Settings > Environments > New environment.** Create two.

**`staging`**

| Setting | Value |
|---|---|
| Required reviewers | none (staging deploys automatically) |
| Deployment branches and tags | Selected branches: `staging` |

**`production`**

| Setting | Value |
|---|---|
| Required reviewers | **You** (add yourself). Every production deploy pauses until you click *Approve and deploy*. |
| Prevent self-review | Unchecked if you are the only person; checked if you have a second reviewer |
| Wait timer | Optional (for example 5 minutes, which gives you time to cancel) |
| Deployment branches and tags | Selected branches: `main` |

### 2.4 Variables and secrets

**Settings > Secrets and variables > Actions**

| Where | Name | Value | Required |
|---|---|---|---|
| Variables tab | `PUBLIC_CONTACT_EMAIL` | The email you want on the site. It is public. | Needed for launch if you have no other contact link |
| Secrets tab | `SYNC_TOKEN` | A fine-grained personal access token for this repository with *Contents: read and write* and *Pull requests: read and write* | Optional. Lets CI run automatically on the sync-back pull requests (see 5.4) |

There are no other secrets. The deploy uses the built-in `GITHUB_TOKEN`.

### 2.5 Pull request settings

**Settings > General > Pull Requests**

| Setting | Value |
|---|---|
| Allow merge commits | Checked |
| Allow squash merging | Checked (default message: pull request title) |
| Allow rebase merging | **Unchecked** (it rewrites commits and makes branches diverge) |
| Allow auto-merge | Checked |
| Automatically delete head branches | Checked |

### 2.6 Protect the three long-lived branches

**Settings > Rules > Rulesets > New ruleset > New branch ruleset.** Create one ruleset named `protected branches`, enforcement *Active*, target branches `development`, `staging` and `main`.

| Rule | Setting |
|---|---|
| Restrict deletions | On |
| Block force pushes | On |
| Require a pull request before merging | On. Required approvals: `1` if you have a collaborator, otherwise `0` (GitHub does not let you approve your own pull request) |
| Require status checks to pass | On. Add **`Quality checks`** and **`Branch flow`** |
| Require branches to be up to date before merging | Optional (stricter, more rebasing) |
| Bypass list | Leave empty. Use the admin bypass only for emergencies |

> The two check names only appear in the picker after the *CI* workflow has run once. Open a trivial pull request into `development` first, then add the checks.

### 2.7 First deployment

1. **Actions > Deploy staging > Run workflow** (branch `staging`). This builds the site and creates the `gh-pages` branch.
2. The last step, *Wait until this version is live*, will fail on this very first run because Pages is not switched on yet. That is normal.
3. **Settings > Pages > Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **`gh-pages`**, folder **`/ (root)`**
   - Save. Wait a minute or two.
4. Back in the failed run, choose **Re-run failed jobs**. It now succeeds.
5. Open `https://<username>.github.io/staging/` and `https://<username>.github.io/staging/version.json`. You should see the staging site with a *staging build* badge, and the commit it was built from.
6. Production is enabled by the first real release (section 5.2).

### 2.8 Optional extras

- **Custom domain:** add it in *Settings > Pages*. GitHub writes a `CNAME` file to `gh-pages`; the publish script preserves it on every production deploy.
- **Code owners:** add `.github/CODEOWNERS` with `* @<username>` to request your own review automatically.
- **Dependabot** is already configured (`.github/dependabot.yml`). It opens weekly pull requests into `development`.

---

## 3. Branch model and merge rules

### 3.1 Branches

| Branch | Lifetime | Created from | Merged into | Protected |
|---|---|---|---|---|
| `main` | permanent | n/a | n/a | Yes |
| `staging` | permanent | `main` | `main` | Yes |
| `development` | permanent | `staging` | `staging` | Yes |
| `feature/<topic>` | days | `development` | `development` | No |
| `fix/<topic>` | days | `development` | `development` | No |
| `chore/`, `docs/`, `refactor/`, `test/`, `ci/`, `perf/<topic>` | days | `development` | `development` | No |
| `hotfix/<topic>` | hours | `main` | `main` | No |

Branch names use lower-case words separated by hyphens, for example `feature/add-publications-section` or `hotfix/wrong-email-link`.

### 3.2 Merge methods (and why)

| Pull request | Method | Why |
|---|---|---|
| feature to `development` | **Squash and merge** | One clean commit per change on `development`. Feature branches are throwaway. |
| `development` to `staging` | **Create a merge commit** | Keeps every commit and the same history on all three branches. Squashing a release creates a new commit, so the branches would diverge. |
| `staging` to `main` | **Create a merge commit** | Same reason. `staging` stays an ancestor of `main`. |
| `hotfix/*` to `main` | **Squash and merge** | One small, easy-to-revert commit. |
| `main` to `staging` / `development` (sync) | **Create a merge commit** | Brings hotfixes back (see 6). |

Never use *Rebase and merge*. It rewrites commit IDs, which breaks the "same history everywhere" property.

### 3.3 Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat: add publications list`, `fix: correct CV link on staging`, `docs: explain rollback`, `chore: update dependencies`, `ci: speed up build`. The squashed commit takes the pull request title, so write that title in the same style.

### 3.4 What the *Branch flow* check enforces

| Pull request into | Allowed from |
|---|---|
| `development` | `feature/*`, `fix/*`, `chore/*`, `docs/*`, `refactor/*`, `test/*`, `ci/*`, `perf/*`, `dependabot/*`, plus `main` and `staging` for sync pull requests |
| `staging` | `development`, or `main` (sync) |
| `main` | `staging`, or `hotfix/*` |

Anything else fails with a message that lists what is allowed.

---

## 4. Daily workflow: building a change

1. **Start from the latest development.**

   ```bash
   git switch development
   git pull
   git switch -c feature/add-publications-section
   ```

2. **Make the change and look at it.**

   ```bash
   npm install          # first time only
   npm run dev          # http://localhost:4321
   ```

   Check desktop and phone width, light and dark theme, and keyboard navigation.

3. **Check before pushing.**

   ```bash
   npm run check        # type check and content validation
   npm run build:ci && npm run verify
   ```

4. **Commit in small steps and push.**

   ```bash
   git add -A
   git commit -m "feat: add publications section"
   git push -u origin feature/add-publications-section
   ```

5. **Open a pull request into `development`.** GitHub offers the default template. CI runs *Quality checks* (type check plus three builds: development, staging under `/staging/`, production) and *Branch flow*.
6. **Fix anything red.** Push more commits to the same branch; CI re-runs.
7. **Merge with Squash and merge.** The branch is deleted automatically.
8. **Keep branches short.** If the branch lives more than a few days, bring it up to date:

   ```bash
   git fetch origin
   git rebase origin/development      # only on your own feature branch
   git push --force-with-lease
   ```

Content-only changes (text, dates, links in `src/data/*.json`) follow exactly the same path. The build validates the JSON, so a typo fails CI instead of the live site.

---

## 5. Releasing: development, staging, production

### 5.1 development to staging

1. Open a pull request: base `staging`, compare `development`. Add `?template=release.md` to the pull request URL to get the release checklist.
2. Wait for *Quality checks* and *Branch flow* to pass.
3. **Create a merge commit.**
4. The **Deploy staging** workflow starts by itself. Watch it in *Actions*:
   - *Build (staging)*: type check, build with base `/staging/`, verify, upload the build.
   - *Publish (staging)*: copy the build into `gh-pages/staging/`, push, then poll `https://<username>.github.io/staging/version.json` until it reports the new commit.
5. Open the staging site and do QA. The page shows a **STAGING BUILD** badge and is hidden from search engines.

**Staging QA checklist**

- [ ] The page loads without console errors
- [ ] Light and dark theme, and the switch works
- [ ] Menu works on a phone width (open, close, pick a section, Escape)
- [ ] The active section highlights while scrolling
- [ ] Download CV works (hero, menu, floating button)
- [ ] Contact links open the right place
- [ ] Time zone card: add and remove a zone, 12/24 hour toggle, hover or arrow keys on the bars
- [ ] Text, dates and spelling are right
- [ ] `https://<username>.github.io/staging/version.json` shows the commit you expect

### 5.2 staging to production

1. Open a pull request: base `main`, compare `staging`, using the release template.
2. Fill in the release checklist. Note the **current** latest production tag as your rollback target:

   ```bash
   git fetch --tags
   git tag --list 'prod-*' --sort=-creatordate | head -3
   ```

3. When checks pass, **Create a merge commit**.
4. **Deploy production** starts. The *Build* job runs first (including the launch gate: CV file present, at least one contact link). The *Publish* job then **pauses and asks for your approval**.
5. Open the run, click **Review deployments**, tick *production*, and **Approve and deploy**.
6. The job publishes to the root of `gh-pages`, waits until `https://<username>.github.io/version.json` reports the new commit, and creates a release tag such as `prod-20261214-101500-abc1234`.
7. Verify production (5.3).
8. Handle the sync-back pull requests (5.4).

### 5.3 Verifying a deployment

- The run's summary lists the site, commit, release tag and run link.
- Open `https://<username>.github.io/version.json`. `sha` must be the commit you released and `environment` must be `production`.
- Load the site in a private window. GitHub Pages caches pages for up to about 10 minutes, so a normal tab may briefly show the old version.
- Spot-check the staging QA list on production.

### 5.4 Sync-back pull requests

After every push to `main`, **Sync main back** opens pull requests `main` to `staging` and `main` to `development` if those branches are behind. They carry the merge commits and any hotfixes so the three branches stay level. Merge them with **Create a merge commit**.

If CI does not start on those pull requests (pull requests created with the default token do not trigger workflows), **close and reopen** each one once, or add the optional `SYNC_TOKEN` secret (2.4) so it happens automatically.

---

## 6. Hotfixes

Use a hotfix only for something wrong on the live site that cannot wait for the normal release.

1. Branch from production:

   ```bash
   git fetch origin
   git switch -c hotfix/wrong-email-link origin/main
   ```

2. Make the smallest possible fix. Test locally.
3. Push and open a pull request: base `main`, compare `hotfix/wrong-email-link`. CI runs.
4. **Squash and merge**, then approve the production deploy (5.2, steps 4 to 7).
5. Merge the sync-back pull requests (5.4) so `staging` and `development` get the fix. **Do not skip this.** Otherwise the next release can overwrite the hotfix.

---

## 7. Rollback strategy

**Principle:** rolling back means putting the last known good version back on the live site. Fix the problem afterwards, calmly, on a normal branch.

### 7.1 Choose the right option

| Situation | Use | Time to recover |
|---|---|---|
| Wrong content, visual bug or broken feature live; site still works | **7.2 Redeploy a previous release tag** (recommended) | A few minutes |
| Site is broken or unreachable, the deploy workflow itself is failing, or you need it back immediately | **7.3 Revert the `gh-pages` commit** | About a minute plus Pages publishing time |
| The bad change must stay out of the codebase | **7.4 Revert on `main`** (after one of the above) | One normal hotfix |
| Staging is wrong | **7.5 Staging** | A few minutes |

### 7.2 Option 1: redeploy a previous release tag (recommended)

This rebuilds an earlier, known-good commit and publishes it through the same checks and approval as any deploy. The code and the site stay in step.

1. Find the last good release tag:

   ```bash
   git fetch --tags
   git tag --list 'prod-*' --sort=-creatordate | head -5
   ```

   Or on GitHub: *Code > Tags*. Open `https://<username>.github.io/version.json` to see which commit is live now. The tag is the one **before** the bad release.
2. **Actions > Deploy production > Run workflow**
   - *Use workflow from:* **`main`**
   - *ref:* the tag, for example `prod-20261214-101500-abc1234`
   - *reason:* what went wrong, for example `Wrong email link on the Contact section`
3. Approve the deployment when the *Publish* job pauses.
4. Verify with 5.3. `version.json` must show the older commit. A new `prod-...` tag is recorded for the rollback itself, so the history of what was live is complete.
5. Continue with 7.6.

Safety: the workflow refuses any commit that is not part of `main`, so a rollback can never publish unreviewed code.

### 7.3 Option 2: instant revert of the `gh-pages` commit

Every deploy is one commit on the `gh-pages` branch, so undoing it restores the previous files without building anything.

```bash
git clone --branch gh-pages --single-branch git@github.com:<username>/<username>.github.io.git pages-fix
cd pages-fix
git log --oneline -5            # find the commit named "deploy production <sha> (run N)"
git revert --no-edit <that-commit>
git push origin gh-pages
```

Pages publishes the revert within a couple of minutes. Check `version.json`. Only the production part (the root) changes if you revert a production commit; `staging/` is unaffected.

Then, **immediately** do 7.4 or redeploy via 7.2. Until then the source on `main` and the live site disagree, and the next deploy would put the bad change back.

### 7.4 Option 3: revert the change in the code

1. Find the merge commit that introduced the problem: `git log --oneline --merges -10 origin/main`.
2. Create a hotfix branch and revert it:

   ```bash
   git fetch origin
   git switch -c hotfix/revert-publications origin/main
   git revert -m 1 <merge-commit-sha>      # for a merge commit; omit -m 1 for a squashed commit
   git push -u origin hotfix/revert-publications
   ```

3. Pull request into `main` (squash), approve the production deploy, then merge the sync-back pull requests (section 6).

### 7.5 Rolling back staging

Staging does not need approval. **Actions > Deploy staging > Run workflow** (workflow from `staging`) with *ref* set to a known-good commit SHA or tag, or fix `staging` normally and let the push redeploy.

### 7.6 After any rollback

- [ ] Confirm production with 5.3 and tell anyone who needs to know
- [ ] **Pause promotions:** do not merge anything into `main` until the cause is understood
- [ ] Open an issue: what happened, what was rolled back to, which tag
- [ ] Fix on a `fix/*` branch into `development`, and go through staging again
- [ ] If the cause was something CI could have caught, add a check (for example to `scripts/verify-build.mjs`)
- [ ] Confirm `staging` and `development` contain no leftover bad commit and that the sync-back pull requests are merged

### 7.7 Limits to know about

- Visitors may see the old or new version for up to about 10 minutes because of Pages caching.
- Settings people stored in their browser (theme, chosen time zones) are untouched by deployments.
- A rollback never changes git history. The tags and the `gh-pages` commits remain as an audit trail.
- If the repository or Pages setting itself is broken, rollback by redeploy cannot help; see Troubleshooting.

### 7.8 Practise it

Once, before you need it: deploy an older commit to **staging** with the manual run in 7.5, check `version.json`, then deploy the latest again. Ten minutes now saves panic later.

---

## 8. How the CI/CD works (reference)

### 8.1 Files

| File | What it is |
|---|---|
| `.github/workflows/ci.yml` | **CI.** Runs on pull requests into `development`, `staging`, `main` and on pushes to `development`. Jobs: *Branch flow*, *Quality checks*, *Dependency audit* (informational). |
| `.github/workflows/deploy-staging.yml` | Triggers on pushes to `staging` (and manual runs). Calls the shared deploy workflow with `environment: staging`. |
| `.github/workflows/deploy-production.yml` | Triggers on pushes to `main` (and manual runs, used for rollbacks). Calls the shared deploy workflow with `environment: production`. |
| `.github/workflows/_deploy.yml` | The shared **build, then publish** pipeline used by both. |
| `.github/workflows/sync-back.yml` | Opens `main` to `staging` and `main` to `development` pull requests after a release. |
| `.github/dependabot.yml` | Weekly dependency and action updates into `development`. |
| `.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/release.md` | Pull request checklists. |
| `scripts/publish-to-pages-branch.sh` | Copies a build into `gh-pages` (root for production, `staging/` for staging). |
| `scripts/verify-build.mjs` | Smoke tests on the built site. |
| `scripts/write-version.mjs` | Writes `version.json` into the build. |
| `scripts/launch-check.mjs` | Reports launch blockers (CV, contact link). Enforced for production. |
| `scripts/add-csp.mjs` | Adds the Content-Security-Policy to staging and production pages (section 9.1). |
| `src/components/Guard.astro` | Production-only DevTools deterrent (section 9.1). |

### 8.2 CI jobs

| Job | Check name | What it does |
|---|---|---|
| Branch flow | `Branch flow` | Fails a pull request that breaks the allowed branch combinations (3.4). |
| Quality checks | `Quality checks` | `npm run check` (types and content rules), then builds and verifies the site three times: development, staging under `/staging/`, production. |
| Dependency audit | `Dependency audit` | `npm audit` for high-severity issues in production dependencies. Does not block merging. |

### 8.3 Deploy pipeline (`_deploy.yml`)

**Build job** (read-only permissions)

1. Check out the requested commit (the pushed commit, or the `ref` you typed).
2. Work out the site URL and base path from the repository name. Staging gets `/staging/` appended.
3. Production only: refuse any commit that is not on `main`.
4. `npm ci`, `npm run check`.
5. `npm run build:ci` with `PUBLIC_SITE_ENV`, `SITE_URL`, `SITE_BASE`, `PUBLIC_CONTACT_EMAIL`, `DEPLOY_SHA`. This builds the site, adds the Content-Security-Policy (staging and production), and writes `version.json`.
6. `npm run verify`: exactly one `<h1>`, valid structured data, correct canonical URL, every local link exists, staging has `noindex` and no sitemap, production has a sitemap and no `noindex`, `version.json` matches the environment, every inline script is covered by the policy, and the DevTools guard is present on production only.
7. Production only: launch gate.
8. Upload the finished build as an artifact (kept 30 days).

**Publish job** (write permission, protected by the environment)

1. Wait for the environment's rules (production approval).
2. Download **the same artifact** the build job made. Nothing is rebuilt after approval.
3. Run `publish-to-pages-branch.sh`.
4. Poll `version.json` on the live site until it reports this commit (up to 10 minutes).
5. Production only: create the `prod-<UTC date>-<time>-<sha>` tag.
6. Write a summary.

Staging and production share the `gh-pages` branch, so the publish jobs take turns (`concurrency: pages-publish`).

### 8.4 What lives on `gh-pages`

```
gh-pages
├── index.html, _astro/, cv/, favicon.svg, robots.txt, sitemap-*.xml   ← production (root)
├── version.json                                                        ← production version
├── CNAME                                                               ← only if you add a custom domain
├── .nojekyll
└── staging/
    ├── index.html, _astro/, cv/, ...                                   ← staging build
    └── version.json                                                    ← staging version
```

A production deploy replaces everything **except** `staging/` and `CNAME`. A staging deploy replaces only `staging/`.

### 8.5 Build-time configuration

| Variable | Set by | Meaning |
|---|---|---|
| `PUBLIC_SITE_ENV` | workflow | `production`, `staging` or `development`. Controls `noindex`, the badge, `robots.txt` and the sitemap. |
| `SITE_URL` | workflow | `https://<username>.github.io` |
| `SITE_BASE` | workflow | `/` for production, `/staging/` for staging |
| `PUBLIC_CONTACT_EMAIL` | repository variable | Public email for the Contact section |
| `DEPLOY_SHA`, `DEPLOY_REF` | workflow | Recorded in `version.json` |

### 8.6 Run the same steps on your computer

```bash
PUBLIC_SITE_ENV=staging SITE_URL=http://localhost:4321 SITE_BASE=/staging/ npm run build:ci
PUBLIC_SITE_ENV=staging SITE_URL=http://localhost:4321 SITE_BASE=/staging/ npm run verify
PUBLIC_SITE_ENV=staging SITE_URL=http://localhost:4321 SITE_BASE=/staging/ npx astro preview
# open http://localhost:4321/staging/
```

(`astro preview` needs the same environment variables as the build, or it serves the wrong path.)

---

## 9. Security notes

- **Least privilege:** the build job can only read. Only the publish job can write, and only after the environment's rules pass.
- **No secrets in the site.** Everything in a Pages site is public, including `version.json`. Do not put private information in any file or variable that reaches the build. `PUBLIC_CONTACT_EMAIL` is public by design.
- **Staging is public.** It is unlisted and blocked from search engines, but anyone with the link can open it. Keep confidential content out of staging.
- **Reviewed code only reaches production:** protected branches, required checks, the *Branch flow* rule, the "must be on `main`" guard, and the approval gate.
- **Actions are pinned to major versions** and kept current by Dependabot. For stricter supply-chain safety, pin each action to a full commit SHA (Dependabot can update those too).
- **`SYNC_TOKEN`, if you create it,** should be fine-grained, limited to this repository, and set to expire.
- Keep the admin bypass on the branch ruleset for real emergencies only.

### 9.1 Browser hardening on production

**Source cannot be hidden from visitors.** A public website has to send its HTML, CSS and JavaScript to each visitor. Nothing a page does can stop the browser menu (*More tools > Developer tools*), a `view-source:` address, turning JavaScript off, or tools such as `curl`. The production guard below only discourages a few casual keyboard and context-menu actions. Treat every published file as public; keep secrets and private data off the site.

What the pipeline adds on top:

| Protection | Where | What it does |
|---|---|---|
| **Content-Security-Policy** | staging and production | A meta-delivered policy limits resource origins and allows inline scripts only when their SHA-256 hash was recorded at build time. Same-origin external scripts are allowed, so this does not reject every possible injected script. Images, fonts, styles and connections to other websites are restricted by the listed directives. |
| **No source maps** | all builds | The build publishes minified code and no `.map` files. |
| **Build verification** | CI and deploys | The deploy fails if any built page lacks the policy, if `script-src` allows `unsafe-inline` or `unsafe-eval`, if an inline script is not covered by a hash, if the guard appears outside production, or if source maps are published. |
| **DevTools deterrent** | production only | Blocks right-click (except in text fields) and the shortcuts F12, Ctrl+Shift+I, J, C and K, Ctrl+U, and Cmd+Option+I, J, C and U. Text selection, copying, the keyboard and screen readers keep working. It never loops `debugger`, which can freeze visitors' browsers. |

The policy is delivered through a `<meta>` tag because GitHub Pages does not provide configurable response headers through this setup. Meta policies do not support every CSP directive; this setup cannot use directives such as `frame-ancestors`. The policy is defense in depth, not a way to conceal code.

The guard is a **deterrent, not security**: it stops casual attempts and nothing more. It exists on production only, so staging and local runs stay fully inspectable for your own debugging.

**To debug something that only happens in production:** reproduce it on the staging site (same code and policy, no deterrent) or locally with `npm run dev`.

**To add an external script, font, image or API:** the policy will block it until you allow it. Add the host to `POLICY` in `scripts/add-csp.mjs` (for example `script-src 'self' https://example.com`), then check staging first. Allowing an external script is a security decision; prefer self-hosting files.

Pages are served with `style-src 'unsafe-inline'` because the site sets a few inline styles (bars, positions). That is a deliberate trade-off: inline styles cannot run code.

---

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| *Wait until this version is live* fails on the very first deploy | Pages is not switched on yet | Section 2.7 step 3, then re-run failed jobs |
| Staging or production shows the old version for several minutes | Pages caching and publishing delay | Wait; use a private window; check `version.json` |
| `Quality checks` fails with `Invalid content in src/data/...` | A typo in a JSON file | The message names the file and field. Fix and push |
| `Branch flow` fails | Wrong source branch for the target | Rename or re-target. See 3.4 |
| *Production only accepts commits that are already on main* | A rollback `ref` that is not on `main` | Choose a `prod-...` tag or a commit from `main` |
| Launch gate fails (CV or contact) | No `public/cv/Rajesh_Ghosh_CV.pdf`, or no email/links | Add the CV; set `PUBLIC_CONTACT_EMAIL`; fill links in `src/data/links.json` |
| Publish job: `Permission denied` or `403` when pushing `gh-pages` | Workflow permissions are read-only | Section 2.2, set *Read and write* |
| Publish job: `Required reviewers` never approves | You are not listed, or *Prevent self-review* is on while you are the only reviewer | Section 2.3 |
| Run cannot start: *Branch is not allowed to deploy to production* | Run launched from a branch other than `main` | *Use workflow from: main* |
| Sync pull request has no checks running | Pull requests made with the default token do not trigger workflows | Close and reopen it, or add `SYNC_TOKEN` |
| Sync workflow: *GitHub Actions is not permitted to create or approve pull requests* | Setting is off | Section 2.2 |
| Staging page loads without styles | Built with the wrong `SITE_BASE` | Rebuild with `SITE_BASE=/staging/`; the workflow does this |
| Site served at `/<repo>/` instead of the domain root | The repository is not named `<username>.github.io` | Rename it, or accept the project-site address (the workflows handle both) |
| Custom domain disappears after a deploy | `CNAME` was removed from `gh-pages` | Re-add the domain in *Settings > Pages*; the script preserves `CNAME` afterwards |
| Something works locally but not on staging/production, console says `Refused to ... Content Security Policy` | The policy blocks a resource that is not part of the site | Self-host it, or add its host to `POLICY` in `scripts/add-csp.mjs` and test on staging |
| `Build verification failed: an inline script is not covered by the policy` | `add-csp.mjs` did not run, or the HTML changed after it | Build with `npm run build:ci` (not `npm run build`) |
| Cannot open DevTools on the live site | The production-only deterrent is working | Use the staging site or `npm run dev`, or the browser menu |
| `npm ci` fails: lock file out of date | `package.json` changed without `package-lock.json` | Run `npm install` locally and commit the lock file |

---

## 11. Checklists and cheat sheet

### Before merging a release into `main`

- [ ] Staging QA list (5.1) passed on the exact commit being released
- [ ] CI green on the release pull request
- [ ] CV file and contact links are correct and contain no phone number or address
- [ ] You know the rollback target tag
- [ ] Nobody else is mid-deploy (check the *Actions* tab)

### Merge method cheat sheet

| Into | From | Click |
|---|---|---|
| `development` | feature, fix, chore, docs | **Squash and merge** |
| `staging` | `development` | **Create a merge commit** |
| `main` | `staging` | **Create a merge commit** |
| `main` | `hotfix/*` | **Squash and merge** |
| `staging`, `development` | `main` (sync) | **Create a merge commit** |

### Useful commands

```bash
git fetch --all --tags --prune                         # refresh everything
git tag --list 'prod-*' --sort=-creatordate | head     # recent production releases
git log --oneline --merges -10 origin/main             # recent releases
git diff --stat origin/main..origin/staging            # what a release would change
git diff --stat origin/staging..origin/development     # what is waiting to go to staging
git switch -c feature/<topic> origin/development       # start a change
```

---

## 12. FAQ

**Why a `gh-pages` branch instead of GitHub's built-in Pages deployment action?**
GitHub allows one Pages site per repository and the official action replaces the whole site on each deploy. Publishing to a branch lets staging live under `/staging/` while production lives at the root, and each environment updates only its own part.

**Why merge commits for releases?**
A squash or rebase creates a new commit, so `staging` and `main` would hold different commits for the same change and drift apart. A merge commit keeps `staging` an ancestor of `main`.

**Can I preview a feature on staging before merging it?**
Yes, but it replaces what is on staging, which can confuse QA of a pending release. Run *Deploy staging* manually with *ref* set to the feature branch, and add that branch pattern to the `staging` environment's allowed branches first. Prefer merging to `development` and testing locally.

**Can I add a development preview site?**
Yes. Add a `deploy-development.yml` that calls `_deploy.yml` with a new environment, extend the publish script with a `development` case that writes to `development/`, and extend the base-path logic. Staging already covers pre-production QA, so this is optional.

**Is the 10-minute wait for the live check too strict?**
It is generous. Pages normally publishes within a few minutes. The wait step exists so a green run means the site is genuinely serving the new version.

**What if I am the only developer?**
Keep everything, but set required approvals to `0` (2.6). You still get automatic checks, the branch rules, the staging QA step and the production approval click, which together protect you from mistakes.
