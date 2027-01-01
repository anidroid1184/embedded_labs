# Contributing

Every change reaches `main` through a pull request, and only when the checks pass.

1. Create a branch: `git switch -c fix/short-name`.
2. Turn on the check of commit messages, once per clone: `git config core.hooksPath .githooks`.
3. Make one commit per feature or fix.
4. Describe what people will notice in [CHANGELOG.md](CHANGELOG.md), under `[Unreleased]`.
5. Test it: `make test`.
6. Open the pull request and wait for the checks.

## Commit messages

They follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`. The scope is optional, the summary says what the commit does, and the first line has at most 72 characters and no period at the end.

| Type | For |
| --- | --- |
| `feat` | Something new for the people who use it |
| `fix` | An error that no longer happens |
| `perf` | The same, faster |
| `refactor`, `style` | Code that changes without changing what it does |
| `docs`, `test` | Documents and tests |
| `build`, `ci`, `chore` | Packages, automation and maintenance |
| `revert` | Undoing an earlier commit |

An exclamation mark, as in `feat!: ...`, warns that something that used to work will not work the same way.

## Versions

Versions follow [Semantic Versioning](https://semver.org): `fix` raises the last number, `feat` the middle one, and a change with `!` the first one. To publish one, move what is under `[Unreleased]` to a new heading such as `## [1.2.0] - 2027-01-31`, use the same number in the package file, if there is one, and name the commit `chore(release): 1.2.0`. When it reaches `main`, GitHub creates the tag and the release with those notes.

## What is checked

| Check | It stops |
| --- | --- |
| Commits and versions | Messages out of format, features without a changelog entry, versions that do not match |
| Passwords and keys | Secrets anywhere in the history ([Gitleaks](https://github.com/gitleaks/gitleaks)) |
| Packages | Packages with known vulnerabilities ([OSV-Scanner](https://google.github.io/osv-scanner/)) |
| Code | Dangerous patterns in the code ([CodeQL](https://codeql.github.com)) |

The same checks run every Monday, because problems in packages are also discovered when nobody changes the code. [Dependabot](.github/dependabot.yml) proposes the updates.
