#!/usr/bin/env bash
# agent-browser wrapper for captioned recordings.
# - Puts ffmpeg on PATH (winget installs it without always adding it), which `record` needs.
# - Pins every call to one browser session (set AB_SESSION to choose it).
# - Adds `overlay`: reads JavaScript from stdin and runs it in the page after injecting overlay.js.
# Usage: bash .claude/skills/record-walkthrough/ab.sh <agent-browser args...>
#        bash .claude/skills/record-walkthrough/ab.sh overlay <<'EOF'
#        __wt.caption("..."); __wt.hl("link=Next", "bad", "label", "below");
#        EOF
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"

if ! command -v ffmpeg >/dev/null 2>&1 && [ -n "${LOCALAPPDATA:-}" ] && command -v cygpath >/dev/null 2>&1; then
  for d in "$(cygpath "$LOCALAPPDATA")"/Microsoft/WinGet/Packages/Gyan.FFmpeg_*/ffmpeg-*/bin; do
    if [ -x "$d/ffmpeg.exe" ]; then PATH="$d:$PATH"; break; fi
  done
fi
export PATH

SESSION="${AB_SESSION:-$(agent-browser session id --scope worktree --prefix walkthrough)}"

if [ "${1:-}" = overlay ]; then
  cat "$HERE/overlay.js" - | agent-browser --session "$SESSION" eval --stdin
  exit
fi
exec agent-browser --session "$SESSION" "$@"
