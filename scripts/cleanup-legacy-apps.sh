#!/usr/bin/env bash
# Delete locked leftover apps/backend and apps/frontend after migration.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

remove_if_present() {
  local dir="$1"
  if [[ ! -d "$dir" ]]; then
    echo "Nothing to delete: $dir"
    return 0
  fi
  if rm -rf "$dir" 2>/dev/null; then
    echo "Deleted $dir"
    return 0
  fi
  echo "Still locked: $dir" >&2
  echo "  Close pnpm dev, Nest, Next, Prisma Studio, and any terminal cd'd into it." >&2
  echo "  Then close this Cursor window or File > Close Folder and run this script again." >&2
  return 1
}

failed=0
remove_if_present "${ROOT}/apps/backend" || failed=1
remove_if_present "${ROOT}/apps/frontend" || failed=1

if [[ "$failed" -eq 0 ]]; then
  echo "Legacy folders removed."
fi
exit "$failed"