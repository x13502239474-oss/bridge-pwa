#!/usr/bin/env bash
# scripts/check.sh
# Single deterministic verification entrypoint for local, cloud, and PR CI.

set -u
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR" || exit 1

FAILED=()

run_step() {
  local label="$1"
  shift
  echo "==> [check] $label"
  if ! "$@"; then
    FAILED+=("$label")
    echo "FAIL: $label" >&2
  fi
}

if [ ! -d "node_modules" ]; then
  if [ -f "package-lock.json" ]; then
    run_step "npm ci" npm ci --no-audit --no-fund
  else
    run_step "npm install" npm install --no-audit --no-fund
  fi
fi

run_step "typecheck" npm run typecheck
run_step "unit & content integrity tests" npm test
run_step "production build (relative subpath)" env VITE_BASE_PATH=./ npm run build

run_step "JSON syntax validation" node -e '
const fs = require("fs");
const path = require("path");
const ignore = new Set(["node_modules", ".git", "dist", "coverage"]);
const bad = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignore.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.name.endsWith(".json") && ent.name !== "tsconfig.json" && !ent.name.startsWith("tsconfig.")) {
      try { JSON.parse(fs.readFileSync(p, "utf8")); }
      catch (e) { bad.push(`${p}: ${e.message}`); }
    }
  }
}
walk(".");
if (bad.length) {
  console.error("Invalid JSON files:\n" + bad.join("\n"));
  process.exit(1);
}
'

run_step "acceptance smoke tests" node --test tests/acceptance/*.test.mjs

if [ "${#FAILED[@]}" -gt 0 ]; then
  echo "" >&2
  echo "=== FAILED CHECKS (${#FAILED[@]}) ===" >&2
  for item in "${FAILED[@]}"; do
    echo " - $item" >&2
  done
  exit 1
fi

echo "==> All checks passed."
exit 0
