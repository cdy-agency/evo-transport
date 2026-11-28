# Monorepo (Turborepo + pnpm)

| Package | Folder (target) | Role |
|---------|-----------------|------|
| `api`   | `apps/api`      | NestJS API |
| `web`   | `apps/web`      | Next.js app |

Package names in `package.json` are **`api`** and **`web`**. Turbo’s terminal UI shows `api#dev` and `web#dev`.

Migrate from `apps/backend` / `apps/frontend` to **`apps/api`** / **`apps/web`**:

```bash
./scripts/rename-apps-to-api-web.sh
pnpm install
./scripts/cleanup-legacy-apps.sh   # removes old folders when Windows unlocks them
```

On Windows, **rename often fails** while Node or the IDE has the folder open (`Permission denied` / `Device or resource busy`). The script then **copies** into `apps/api` and `apps/web`; `pnpm-workspace.yaml` points only at those paths. Run **`cleanup-legacy-apps.sh`** after stopping `pnpm dev` and closing terminals in the old directories.

**PowerShell:** `powershell -File ./scripts/rename-apps-to-api-web.ps1`

## Commands

```bash
pnpm dev          # Turbo TUI — both api + web
pnpm dev:api      # API only
pnpm dev:web      # Web only
pnpm build        # Build all
pnpm lint         # ESLint in all packages
pnpm format       # Prettier write (root)
```

## Tooling

- **Turbo** — `turbo.json` uses `"ui": "tui"` for the split-pane task runner.
- **Husky** — pre-commit runs **lint-staged** (Prettier on staged files). Run **`pnpm lint`** before pushing.
- **ESLint** — per app (`eslint.config.mjs`).
- **Prettier** — root `.prettierrc` shared by apps.