// Writes dist/version.json: which commit and environment a build came from.
// CI uses it to confirm a deployment is live; people use it to check what is online.
import fs from 'node:fs';

// DEPLOY_SHA is set by the deploy workflow so that a rollback build reports the commit it was built from.
const sha = process.env.DEPLOY_SHA || process.env.GITHUB_SHA || 'local';

const info = {
  environment: process.env.PUBLIC_SITE_ENV || 'development',
  sha: sha,
  shortSha: sha.slice(0, 7),
  ref: process.env.DEPLOY_REF || process.env.GITHUB_REF_NAME || 'local',
  builtAt: new Date().toISOString(),
  run: process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null,
};

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/version.json', `${JSON.stringify(info, null, 2)}\n`);
console.log('Wrote dist/version.json', info);
