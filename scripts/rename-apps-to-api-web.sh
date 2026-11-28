#!/usr/bin/env bash
# Migrate apps/backend + apps/frontend -> apps/api + apps/web.
# On Windows, folder rename often fails while Node/Cursor holds a lock.
# This script tries git mv first, then robocopy/copy + git index update.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="${ROOT}/apps/backend"
FRONTEND="${ROOT}/apps/frontend"
API="${ROOT}/apps/api"
WEB="${ROOT}/apps/web"

warn() { echo "==> $*" >&2; }

try_git_mv() {
  local from="$1" to="$2"
  git -C "$ROOT" mv "$from" "$to" 2>/dev/null
}

try_mv() {
  local from="$1" to="$2"
  mv "$from" "$to" 2>/dev/null
}

migrate_one() {
  local from="$1" to="$2" label="$3"

  if [[ -d "$to" ]]; then
    warn "apps/$(basename "$to") already exists."
    return 0
  fi
  if [[ ! -d "$from" ]]; then
    warn "apps/$(basename "$from") not found — nothing to do for $label."
    return 0
  fi

  if try_git_mv "$from" "$to"; then
    echo "Renamed (git mv) apps/$(basename "$from") -> apps/$(basename "$to")"
    return 0
  fi
  if try_mv "$from" "$to"; then
    echo "Renamed (mv) apps/$(basename "$from") -> apps/$(basename "$to")"
    return 0
  fi

  warn "Rename blocked (folder in use). Copying to apps/$(basename "$to") instead…"
  if command -v robocopy &>/dev/null; then
    mkdir -p "$to"
    # /E copy subdirs; exit codes 0-7 are success for robocopy
    robocopy "$(cygpath -w "$from")" "$(cygpath -w "$to")" /E /NFL /NDL /NJH /NJS /nc /ns /np || true
  else
    cp -a "$from" "$to"
  fi

  if git -C "$ROOT" rev-parse --is-inside-work-tree &>/dev/null; then
    git -C "$ROOT" add "$to"
    if git -C "$ROOT" rm -r --cached -f "$from" &>/dev/null; then
      echo "Git now tracks apps/$(basename "$to") only (legacy path staged for removal)."
    else
      warn "Could not update git index for $from — run: git add apps/api apps/web && git rm -r --cached apps/backend apps/frontend"
    fi
  fi

  echo "Copied apps/$(basename "$from") -> apps/$(basename "$to")"
  warn "Delete the old folder when nothing is locking it: ./scripts/cleanup-legacy-apps.sh"
}

migrate_one "$BACKEND" "$API" "API"
migrate_one "$FRONTEND" "$WEB" "Web"

cat <<EOF

Workspace packages are apps/api and apps/web (see pnpm-workspace.yaml).

Next:
  pnpm install
  ./scripts/cleanup-legacy-apps.sh   # after closing dev servers / Cursor on those paths

EOF