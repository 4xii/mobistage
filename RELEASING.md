# Releasing `mobistage`

MobiStage uses **GitHub Actions** for CI, GitHub Pages playground hosting, and automated npm publishing with provenance.

## One-Time Setup (Do Once)

1. **Choose one npm auth method** for GitHub Actions (publishing under your `4xi` npm account — no org required):
   - **Option A — Trusted Publishing (Recommended, zero secrets):**
     On npmjs.com → `mobistage` → Settings → Publishing Access → add GitHub Actions publisher:
     - Owner: `4xii`
     - Repository: `mobistage`
     - Workflow filename: `release.yml`
   - **Option B — `NPM_TOKEN` Secret:**
     Create an npm **Granular Access Token** on `https://www.npmjs.com/settings/4xi/tokens` with `Read and write` permission:
     - For the **very first publish** (before `mobistage` exists on npm), select **All packages**.
     - After `0.1.0` is published, you can narrow it to `mobistage` only (or delete the token and switch to Option A Trusted Publishing).
     Add the token at `https://github.com/4xii/mobistage/settings/secrets/actions` as `NPM_TOKEN`.
2. **Enable GitHub Pages:**
   Go to `https://github.com/4xii/mobistage/settings/pages` → Source: **GitHub Actions**.

## One-Command Release (Every Future Release)

```bash
# Optional dry run first (checks typecheck, build, npm tarball — touches nothing)
pnpm release:dry

# Publish a patch / minor / major release:
pnpm release:patch   # 0.1.0 -> 0.1.1
pnpm release:minor   # 0.1.0 -> 0.2.0
pnpm release:major   # 0.1.0 -> 1.0.0

# Or an exact version / prerelease:
pnpm release 0.2.0-beta.1
```

What `pnpm release:*` does automatically:
1. Confirms you are on `main` with a clean working tree.
2. Runs `pnpm typecheck`, `pnpm build`, and `npm pack --dry-run`.
3. Bumps `version` in `package.json`, `packages/phone-3d/package.json`, and `apps/studio/package.json`.
4. Commits `chore(release): vX.Y.Z`, creates git tag `vX.Y.Z`, and runs `git push origin main --follow-tags`.
5. GitHub Actions (`.github/workflows/release.yml`) automatically verifies the tag matches `package.json`, publishes `mobistage@X.Y.Z` to npm with `--provenance`, and creates the GitHub Release with auto-generated notes.

## AI Coding Shortcut

As the author, you can just tell your AI coding assistant:

> "Read `RELEASING.md`, verify `pnpm release:dry`, and publish a patch release."
