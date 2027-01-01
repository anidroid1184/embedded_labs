# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Each version links to the code as it was at that point.

## [Unreleased]

### Security

- Automatic checks on every change: commit messages, versions, secrets, packages with known vulnerabilities and code analysis.
- Newer packages in the site and the API, which fix all their known vulnerabilities, including several in React Router.

## [0.6.0] - 2027-01-01

### Added

- 43 animated experiments.
- `struct` and interrupts in the C simulator.
- Spaced review, glossary with 127 words and library filters.
- Deeper reading in every lesson, with its sources.
- Weekly check of the links.

### Fixed

- Broken links.

## [0.5.0] - 2027-01-01

### Added

- The complete path: 24 units and 124 lessons, including Arduino, ESP32, assembly and embedded Linux.
- ARM assembly simulator, and a C and Arduino simulator with a debugger.
- 3D boards, and debugging exercises.
- Library of links in every unit.
- Image and description for shared links.

## [0.4.0] - 2026-12-31

### Added

- Path of 12 units and 64 lessons, with match and order exercises.
- Game with levels, missions, badges, unit bosses and arcade.

### Changed

- The web app is grouped by feature.
- README with the purpose of the project, install options and roadmap.

## [0.3.0] - 2026-12-30

### Added

- Learning path, exercises and student profile in the web app.
- 32 more lessons, organized by unit and checked with a JSON Schema.
- Students in the API. Guests from 0.2 keep their progress.

### Changed

- The backend has one module per responsibility, with SQLModel and Alembic.
- Docker, CI and docs follow the new layout.

## [0.2.0] - 2026-08-21

### Added

- Spanish and English, with a language toggle that is remembered.

### Changed

- The backend moved from Rust (Axum) to Python (FastAPI).

## [0.1.0] - 2026-08-09

### Added

- First prototype: visual bit lab, with a lessons API, Postgres and Docker Compose.
- Static demo on GitHub Pages, with progress saved in the browser.
- MIT license and a README in English.

### Security

- Gitleaks on every push, and credentials required from `.env`.

[Unreleased]: https://github.com/anidroid1184/embedded_labs/compare/4cc504e3d9e6...HEAD
[0.6.0]: https://github.com/anidroid1184/embedded_labs/tree/4cc504e3d9e6cad932dc34a705b8aa471a640486
[0.5.0]: https://github.com/anidroid1184/embedded_labs/tree/0c4e9acf8d5c158afeb30e532c87129c81ec652c
[0.4.0]: https://github.com/anidroid1184/embedded_labs/tree/f33b9a13d75cf5ef061ae8c7137edc44d666cad4
[0.3.0]: https://github.com/anidroid1184/embedded_labs/tree/529f7c6ddbe1f54bc0e1d4f3f8baede362ba1a0c
[0.2.0]: https://github.com/anidroid1184/embedded_labs/tree/58ba0a690234a2186dd8967e6ebef08db43da06e
[0.1.0]: https://github.com/anidroid1184/embedded_labs/tree/667a99a935e19cb568f1a31d01a285c88148adc7
