#!/usr/bin/env bash
# .claude/hooks/on-stop.sh
# Runs scripts/check.sh in remote sessions (or locally when CLAUDE_ENFORCE_LOCAL_HOOK=1).

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ] && [ "${CLAUDE_ENFORCE_LOCAL_HOOK:-}" != "1" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 2

TRIES_FILE="${TMPDIR:-/tmp}/claude-check.tries"
LOG_FILE="${TMPDIR:-/tmp}/claude-check.log"

if bash scripts/check.sh > "$LOG_FILE" 2>&1 < /dev/null; then
  rm -f "$TRIES_FILE"
  exit 0
fi

echo try >> "$TRIES_FILE"
if [ "$(wc -l < "$TRIES_FILE")" -gt 3 ]; then
  rm -f "$TRIES_FILE"
  echo '{"systemMessage": "scripts/check.sh is still failing after three tries"}'
  exit 0
fi

echo "scripts/check.sh failed:" >&2
tail -n 80 "$LOG_FILE" | tail -c 8000 >&2
echo "If a check is wrong or you can't reach something, don't work around it. Say what's blocking you." >&2
echo "Checks failed"
exit 2
