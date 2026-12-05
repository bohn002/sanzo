#!/usr/bin/env sh
# Install the wada-palette skill without the plugin system.
#
#   ./install.sh                  link into ~/.claude/skills (updates with git pull)
#   ./install.sh --copy           copy instead of link
#   ./install.sh --project DIR    install into DIR/.claude/skills instead
#   ./install.sh --uninstall      remove it (add --project DIR for a project install)
set -eu

here=$(cd "$(dirname "$0")" && pwd)
src="$here/skills/wada-palette"
dest_root="$HOME/.claude/skills"
mode=link
action=install

while [ $# -gt 0 ]; do
  case "$1" in
    --copy) mode=copy ;;
    --project) shift; dest_root="$(cd "${1:?--project needs a directory}" && pwd)/.claude/skills" ;;
    --uninstall) action=uninstall ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
  shift
done

dest="$dest_root/wada-palette"

if [ "$action" = uninstall ]; then
  if [ -L "$dest" ] || [ -d "$dest" ]; then rm -rf "$dest"; echo "Removed $dest"; else echo "Nothing at $dest"; fi
  exit 0
fi

command -v bun >/dev/null 2>&1 || echo "Note: the skill runs its tool with bun. Install it from https://bun.sh" >&2

mkdir -p "$dest_root"
if [ -e "$dest" ] || [ -L "$dest" ]; then
  echo "$dest already exists. Run with --uninstall first to replace it." >&2
  exit 1
fi

if [ "$mode" = link ]; then
  ln -s "$src" "$dest"
  echo "Linked $dest -> $src"
else
  cp -R "$src" "$dest"
  echo "Copied skill to $dest"
fi
echo "Restart Claude Code (or start a new session) to load it."
