## Release: <development -> staging | staging -> main>

### Included changes
<!-- Paste the list of merged PRs, or use "Generate release notes". -->

### Checks before merging
- [ ] CI is green on this pull request
- [ ] For staging -> main: QA passed on the staging site (https://<user>.github.io/staging/)
- [ ] For staging -> main: CV file and contact links are correct
- [ ] Rollback target noted (latest `prod-...` tag): `________`

### Merge method
**Create a merge commit** (never squash a release). This keeps development, staging and main in step.
