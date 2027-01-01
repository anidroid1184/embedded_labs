#!/usr/bin/env bash
# Rules for commits and versions. CONTRIBUTING.md explains them.
#   rules.sh message FILE       checks the message of one commit (the git hook uses this)
#   rules.sh title TEXT         checks the title of a pull request
#   rules.sh commits BASE HEAD  checks every commit after BASE, and that the changelog was updated
#   rules.sh versions           checks that CHANGELOG.md and the package files agree
#   rules.sh list               prints "version commit" for each version, oldest first
#   rules.sh notes VERSION      prints what CHANGELOG.md says about a version
set -euo pipefail

TYPES='feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert'
MAX=72
NUMBER='[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?'
failed=0

error() {
  failed=1
  if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "::error::$1"; else echo "error: $1" >&2; fi
}

# check_subject SUBJECT [no-limit]
check_subject() {
  # Git and GitHub write these two themselves.
  case $1 in 'Merge '* | 'Revert "'*) return ;; esac
  if ! [[ $1 =~ ^($TYPES)(\([a-z0-9._/-]+\))?!?:\ [^[:space:]] ]]; then
    error "\"$1\" must look like \"type(scope): summary\". Types: ${TYPES//|/, }."
    return
  fi
  if [ "${2:-}" != no-limit ] && [ "${#1}" -gt $MAX ]; then
    error "\"$1\" has ${#1} characters; the limit is $MAX."
  fi
  if [[ $1 == *. ]]; then error "\"$1\" must not end with a period."; fi
}

check_commits() {
  local base=$1 head=$2 range sha subject author needs_entry=
  # A new branch or a rewritten one has no usable base: check only the last commit.
  if git merge-base "$base" "$head" >/dev/null 2>&1; then range="$base..$head"; else range="$head^!"; fi
  while read -r sha; do
    subject=$(git log -1 --format=%s "$sha")
    author=$(git log -1 --format=%an "$sha")
    if [ "$author" = 'dependabot[bot]' ]; then
      check_subject "$subject" no-limit
    else
      check_subject "$subject"
      if [[ $subject =~ ^(feat|fix|perf)[\(!:] ]]; then needs_entry=$subject; fi
    fi
  done < <(git rev-list --no-merges "$range")
  if [ -n "$needs_entry" ] && [ -z "$(git log --format=%h "$range" -- CHANGELOG.md)" ]; then
    error "\"$needs_entry\" changes what the project does: describe it in CHANGELOG.md, under [Unreleased]."
  fi
}

versions() { sed -nE "s/^## \[v?($NUMBER)\].*/\1/p" CHANGELOG.md; }

package_versions() {
  local file
  if [ -f package.json ]; then
    sed -nE 's/^  "version": "([^"]+)".*/package.json \1/p' package.json
  fi
  for file in Cargo.toml */Cargo.toml; do
    [ -f "$file" ] || continue
    awk -v f="$file" '/^\[/ {p = ($0 == "[package]" || $0 == "[workspace.package]")}
      p && /^version *= *"/ {split($0, a, "\""); print f, a[2]}' "$file"
  done
}

check_versions() {
  local latest file version line previous=
  while read -r line; do
    if ! [[ $line =~ ^\#\#\ \[v?$NUMBER\]\ -\ [0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
      error "CHANGELOG.md: \"$line\" must look like \"## [1.2.3] - 2027-01-31\"."
    fi
  done < <(grep -E '^## \[' CHANGELOG.md | grep -viE '^## \[unreleased\]')
  while read -r version; do
    if [ -n "$previous" ] && { [ "$version" = "$previous" ] ||
      [ "$(printf '%s\n%s\n' "$version" "$previous" | sort -V | tail -1)" != "$previous" ]; }; then
      error "CHANGELOG.md: $previous must be newer than $version, which is below it."
    fi
    previous=$version
  done < <(versions)
  latest=$(versions | head -1)
  if [ -z "$latest" ]; then error 'CHANGELOG.md has no version yet.'; fi
  while read -r file version; do
    if [ "$version" != "$latest" ]; then
      error "$file says $version, but the last version in CHANGELOG.md is $latest."
    fi
  done < <(package_versions)
}

# The commit comes from the link of the version at the end of CHANGELOG.md, or from its
# "chore(release): VERSION" commit. Without either, only the newest version can be published.
list() {
  local version commit
  versions | tac | while read -r version; do
    commit=$(sed -nE "s#^\[v?${version//./\\.}\]: .*/(tree|commit)/([0-9a-f]{7,40})\$#\2#p" CHANGELOG.md)
    if [ -z "$commit" ]; then
      commit=$(git log -1 --format=%H --extended-regexp --grep="^chore\(release\): v?${version//./\\.}\$")
    fi
    echo "$version $commit"
  done
}

notes() {
  awk -v v="$1" '/^## \[/ {p = (index($0, "## [" v "]") == 1 || index($0, "## [v" v "]") == 1); next}
    /^\[[^]]+\]: / {next} p' CHANGELOG.md | sed '/./,$!d'
}

case ${1:-} in
  message) check_subject "$(grep -v '^#' "$2" | head -1)" ;;
  title) check_subject "$2" "${3:-}" ;;
  commits) check_commits "$2" "$3" ;;
  versions) check_versions ;;
  list) list ;;
  notes) notes "$2" ;;
  *) sed -n '2,9s/^# \{0,1\}//p' "$0"; exit 2 ;;
esac
exit $failed
