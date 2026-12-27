#!/usr/bin/env bash
# Verify every agent's skill symlink resolves to a SKILL.md with valid frontmatter.
set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/lib/skills.sh"

fail=0

check_skill() {
  local skill="$1" agent="$2"
  local name link
  name="$(basename "$skill")"
  link="$PROJECT_ROOT/.$agent/skills/$name"
  if [ ! -L "$link" ]; then
    echo "MISSING link: $link"
    fail=1
    return
  fi
  if [ ! -f "$link/SKILL.md" ]; then
    echo "BROKEN link: $link"
    fail=1
    return
  fi
  head -1 "$link/SKILL.md" | grep -q '^---$' || { echo "BAD frontmatter start: $link/SKILL.md"; fail=1; }
  grep -q '^name:' "$link/SKILL.md" || { echo "NO name: $link/SKILL.md"; fail=1; }
  grep -q '^description:' "$link/SKILL.md" || { echo "NO description: $link/SKILL.md"; fail=1; }
}

for agent in "${AGENTS[@]}"; do
  for_each_skill check_skill "$agent"
done

if [ "$fail" -eq 0 ]; then
  echo "All skill links OK"
fi
exit "$fail"
