# Shared read-only helpers for the skill scripts. Source this file.
# Single source of truth for the project root, skills directory, and the
# agent directories that skills are exposed to.
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SKILLS_ROOT="$PROJECT_ROOT/skills"

# Agent directories that skills are symlinked into (relative to project root).
AGENTS=(claude agents)

# for_each_skill <callback> [args...]: invoke callback with a skill directory
# path followed by any extra args. Skill directories are the immediate
# subdirectories of $SKILLS_ROOT.
for_each_skill() {
  local cb="$1"
  shift
  local skill
  for skill in "$SKILLS_ROOT"/*/; do
    [ -d "$skill" ] || continue
    "$cb" "$skill" "$@"
  done
}
