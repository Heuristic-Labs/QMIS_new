#!/usr/bin/env bash
# Sync QMIS_new into Heuristic-Labs/QMIS_frontend and QMIS_backend deploy mirrors.
# Usage (from monorepo root): ./scripts/sync-deploy-mirrors.sh [--push]
# --push commits and pushes each mirror. Do not pass --push without deploy approval.
set -euo pipefail

PUSH=0
[[ "${1:-}" == "--push" ]] && PUSH=1

MONO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PARENT="$(dirname "$MONO_ROOT")"
FE_ROOT="$PARENT/QMIS_frontend"
BE_ROOT="$PARENT/QMIS_backend"
SHA="$(git -C "$MONO_ROOT" rev-parse --short HEAD)"
MSG="Sync deploy mirror from QMIS_new@$SHA"

ensure_repo() {
  local path="$1" url="$2"
  mkdir -p "$path"
  if [[ ! -d "$path/.git" ]]; then
    git -C "$path" init -b main
    git -C "$path" remote add origin "$url"
  fi
}

preserve_items() {
  local dest="$1" tmp="$2"
  shift 2
  mkdir -p "$tmp"
  local item
  for item in "$@"; do
    if [[ -e "$dest/$item" ]]; then
      cp -a "$dest/$item" "$tmp/"
    fi
  done
}

restore_items() {
  local dest="$1" tmp="$2"
  shift 2
  local item
  for item in "$@"; do
    if [[ -e "$tmp/$item" ]]; then
      rm -rf "$dest/$item"
      cp -a "$tmp/$item" "$dest/"
    fi
  done
}

sync_frontend() {
  ensure_repo "$FE_ROOT" "https://github.com/Heuristic-Labs/QMIS_frontend.git"
  local tmp
  tmp="$(mktemp -d)"
  # Keep deploy-only files that live only on the mirror.
  preserve_items "$FE_ROOT" "$tmp" Dockerfile .dockerignore nginx.conf .github
  find "$FE_ROOT" -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
  local item
  for item in package.json package-lock.json vite.config.js index.html eslint.config.js \
              vercel.json .env.example .gitignore LICENSE public src; do
    [[ -e "$MONO_ROOT/$item" ]] && cp -a "$MONO_ROOT/$item" "$FE_ROOT/"
  done
  restore_items "$FE_ROOT" "$tmp" Dockerfile .dockerignore nginx.conf .github
  rm -rf "$tmp"
  cat > "$FE_ROOT/README.md" <<EOF
# QMIS ERP — Frontend (deploy mirror)

React / Vite web app for Queen Mira International School ERP.

**Source of truth:** Heuristic-Labs/QMIS_new. Deploy with \`npm ci && npm run build\`.
Set \`VITE_API_BASE_URL\` to the QMIS_backend host.

Synced from monorepo commit: $SHA
EOF
}

sync_backend() {
  ensure_repo "$BE_ROOT" "https://github.com/Heuristic-Labs/QMIS_backend.git"
  local tmp
  tmp="$(mktemp -d)"
  preserve_items "$BE_ROOT" "$tmp" Dockerfile .dockerignore .github
  find "$BE_ROOT" -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
  rsync -a --exclude '.venv' --exclude '__pycache__' --exclude '.pytest_cache' \
        --exclude 'uploads' --exclude 'local' --exclude '*.db' --exclude '.env' \
        --exclude '.env.*' --exclude '.env.staging' --exclude '_tmp_*' --exclude '*.dump' --exclude '*.xlsx' \
        --exclude 'cred.txt' \
        "$MONO_ROOT/backend/" "$BE_ROOT/"
  # rsync --exclude '.env.*' also skips .env.example, so restore the placeholder template.
  cp -a "$MONO_ROOT/backend/.env.example" "$BE_ROOT/.env.example"
  find "$BE_ROOT" -maxdepth 1 -type f -name '.env*' ! -name '.env.example' -delete
  if [[ -d "$BE_ROOT/scripts" ]]; then
    find "$BE_ROOT/scripts" -maxdepth 1 -type f \( \
      -name '_verify_client*' -o -name '_audit_extras*' -o -name '_list_aws*' -o -name '_post_purge*' -o -name '_tmp_*' \
    \) -delete
  fi
  restore_items "$BE_ROOT" "$tmp" Dockerfile .dockerignore .github
  rm -rf "$tmp"
  cat > "$BE_ROOT/.gitignore" <<'EOF'
.env
.env.*
!.env.example
.venv
__pycache__/
.pytest_cache/
*.db
.env.staging
uploads/
local/
**/cred.txt
EOF
  mkdir -p "$BE_ROOT/uploads"
  : > "$BE_ROOT/uploads/.gitkeep"
}

commit_push() {
  local path="$1"
  git -C "$path" add -A
  if git -C "$path" diff --cached --quiet; then
    echo "[$path] no changes"
    return
  fi
  git -C "$path" -c user.email="dev@heuristiclabs.local" -c user.name="QMIS Deploy Mirror" commit -m "$MSG"
  git -C "$path" push -u origin HEAD:main
}

echo "Monorepo: $MONO_ROOT ($SHA)"
sync_frontend
sync_backend

if [[ "$PUSH" -eq 1 ]]; then
  commit_push "$FE_ROOT"
  commit_push "$BE_ROOT"
  echo "Mirrors pushed."
else
  echo "Sync complete (no push). Re-run with --push to commit and push."
fi
