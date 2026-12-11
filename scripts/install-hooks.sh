#!/usr/bin/env bash
cd "$(git rev-parse --show-toplevel)" || exit 2
printf "#!/usr/bin/env bash
exec node \"\$(git rev-parse --show-toplevel)/scripts/secret-scan.js\"
" > .git/hooks/pre-push
chmod +x .git/hooks/pre-push
# New version on every commit that changes the site, so phones load the new files right away.
printf "#!/usr/bin/env bash
root=\"\$(git rev-parse --show-toplevel)\"
if git diff --cached --name-only | grep -qvE '^(test/|apps-script/|scripts/|README.md|_private/)'; then
  node \"\$root/scripts/bump-version.js\" && git add \"\$root/index.html\" \"\$root/version.json\"
fi
" > .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
echo "pre-push secret scan + pre-commit version bump installed"
