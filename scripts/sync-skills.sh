#!/usr/bin/env bash
# Create/refresh symlinks so every agent's skill directory points at skills/<name>.
# Single source of truth: skills/<name>/SKILL.md
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/skills"

AGENTS=(claude agents)

for agent in "${AGENTS[@]}"; do
  dir="$ROOT/.$agent/skills"
  mkdir -p "$dir"
  for skill in "$SRC"/*/; do
    name="$(basename "$skill")"
    link="$dir/$name"
    target="../../skills/$name"
    if [ -L "$link" ]; then
      if [ "$(readlink "$link")" != "$target" ]; then
        rm "$link"
        ln -s "$target" "$link"
      fi
    elif [ -e "$link" ]; then
      echo "warning: $link exists and is not a symlink; leaving it" >&2
    else
      ln -s "$target" "$link"
    fi
  done
done

echo "Skills synced to: ${AGENTS[*]}"
