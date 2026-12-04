#!/bin/bash
cd "$(dirname "$0")/.." || exit 1

SUMMARY='cases failed| exempt$| texts, '
TSX="pnpm dlx tsx"
ENV="--env-file=.env.local"

step() {
  local name=$1 out
  shift
  if out=$("$@" 2>&1); then
    grep -E "$SUMMARY" <<<"$out" | sed "s/^/$(printf '%-10s' "$name")/"
  else
    printf '%s\n%s failed\n' "$out" "$name"
    exit 1
  fi
}

step texts    python3 scripts/verbatim/dump-texts.py
step verify   python3 scripts/verify/verify.py
step pricing  $TSX $ENV scripts/builder/check-pricing.ts
step counting $TSX $ENV scripts/builder/check-counting.ts
step saved    $TSX $ENV scripts/builder/check-saved-list.ts
step editor   $TSX scripts/builder/check-list-editor.ts
step draft    $TSX scripts/builder/check-list-draft.ts
step words    $TSX $ENV scripts/builder/check-option-words.tsx
step items    $TSX $ENV scripts/builder/check-item-words.tsx
