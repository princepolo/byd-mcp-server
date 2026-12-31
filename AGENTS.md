# Agent notes

This is a public repository. Do not commit tenant secrets.

## Secrets

Keep these only in a local `.env` file or a secret store. Do not commit, log, or paste them into issues, pull requests, docs, tests, fixtures, or scanner config:

- Tenant hostname
- Usernames
- Passwords
- Other tenant secrets

Copy [`.env.example`](.env.example) to `.env` for local work. `.env` is gitignored.

## Secret scanning

- GitHub Actions runs gitleaks on pull requests and pushes.
- Install the local hook with `pre-commit install`, or `git config core.hooksPath .githooks`.
- Extra tenant-value patterns, if needed, come from the GitHub Actions secret `GITLEAKS_TENANT_CONFIG` or the untracked local file `.gitleaks-tenant.toml`. Never commit that pattern list.
