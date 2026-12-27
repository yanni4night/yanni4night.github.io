#!/usr/bin/env bash
# Create/refresh symlinks so every agent's skill directory points at skills/<name>.
# Single source of truth: skills/<name>/SKILL.md
set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/lib/skills.sh"

link_skill() {
  local skill="$1" agent="$2"
  local name target link
  name="$(basename "$skill")"
  target="../../skills/$name"
  link="$PROJECT_ROOT/.$agent/skills/$name"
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
}

for agent in "${AGENTS[@]}"; do
  mkdir -p "$PROJECT_ROOT/.$agent/skills"
  for_each_skill link_skill "$agent"
done

echo "Skills synced to: ${AGENTS[*]}"
