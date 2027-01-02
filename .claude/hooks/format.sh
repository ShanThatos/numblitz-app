#!/bin/bash
file=$(jq -r '.tool_input.file_path // empty')
cd "$CLAUDE_PROJECT_DIR" || exit 0
case "$file" in
  "$PWD"/*.ts | "$PWD"/*.tsx | "$PWD"/*.js) ;;
  *) exit 0 ;;
esac
[ -x node_modules/.bin/prettier ] && node_modules/.bin/prettier --write --log-level warn "$file"
exit 0
