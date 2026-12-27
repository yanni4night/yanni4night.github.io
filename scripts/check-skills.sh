#!/usr/bin/env bash
# Verify every agent's skill symlink resolves to a SKILL.md with valid frontmatter.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AGENTS=(claude agents)
fail=0

for agent in "${AGENTS[@]}"; do
  dir="$ROOT/.$agent/skills"
  for skill in "$ROOT"/skills/*/; do
    name="$(basename "$skill")"
    link="$dir/$name"
    if [ ! -L "$link" ]; then
      echo "MISSING link: $link"
      fail=1
      continue
    fi
    if [ ! -f "$link/SKILL.md" ]; then
      echo "BROKEN link: $link"
      fail=1
      continue
    fi
    head -1 "$link/SKILL.md" | grep -q '^---$' || { echo "BAD frontmatter start: $link/SKILL.md"; fail=1; }
    grep -q '^name:' "$link/SKILL.md" || { echo "NO name: $link/SKILL.md"; fail=1; }
    grep -q '^description:' "$link/SKILL.md" || { echo "NO description: $link/SKILL.md"; fail=1; }
  done
done

if [ "$fail" -eq 0 ]; then
  echo "All skill links OK"
fi
exit "$fail"
