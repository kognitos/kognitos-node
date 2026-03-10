## [1.0.2](https://github.com/kognitos/kognitos-node/compare/v1.0.1...v1.0.2) (2026-03-10)


### Bug Fixes

* update README and LICENSE for @kognitos/node ([#12](https://github.com/kognitos/kognitos-node/issues/12)) ([cd1b46d](https://github.com/kognitos/kognitos-node/commit/cd1b46d7da5596edd33cc9bcea2205dbee263011))

## [1.0.1](https://github.com/kognitos/kognitos-node/compare/v1.0.0...v1.0.1) (2026-03-09)


### Bug Fixes

* scope npm package to @kognitos/kognitos-node ([#9](https://github.com/kognitos/kognitos-node/issues/9)) ([bb66766](https://github.com/kognitos/kognitos-node/commit/bb66766cbae389686199bd7c66a4d39ab13012a4))

# 1.0.0 (2026-03-09)


### Bug Fixes

* add Java setup to generate workflow ([#3](https://github.com/kognitos/kognitos-node/issues/3)) ([728a8e2](https://github.com/kognitos/kognitos-node/commit/728a8e2023be46b770dd568c5d23eee642511967))
* update README package name to kognitos-js ([#2](https://github.com/kognitos/kognitos-node/issues/2)) ([d1409cf](https://github.com/kognitos/kognitos-node/commit/d1409cfc034326af8384e82fbcf73383296e1df5))
* use app token to fetch openapi spec from private repo ([#6](https://github.com/kognitos/kognitos-node/issues/6)) ([f23b391](https://github.com/kognitos/kognitos-node/commit/f23b3912ac97221140c930d697a93240e00f8e6f))
* use repository_dispatch for cross-repo trigger ([#5](https://github.com/kognitos/kognitos-node/issues/5)) ([f120cff](https://github.com/kognitos/kognitos-node/commit/f120cffbe6bff09d32e6b30c922c9ce1464d97bb))
* use semver bot token for git push ([#4](https://github.com/kognitos/kognitos-node/issues/4)) ([fe69efe](https://github.com/kognitos/kognitos-node/commit/fe69efe8a22445e74fd3697cf3a28f7d6b3b8501))


### Features

* initial kognitos-js SDK setup ([#1](https://github.com/kognitos/kognitos-node/issues/1)) ([0b85818](https://github.com/kognitos/kognitos-node/commit/0b8581808e6fb7ad4f2c97445acf28d4f5ec1d8b))
* Kognitos Node.js SDK v0.1.0 ([#7](https://github.com/kognitos/kognitos-node/issues/7)) ([59b6e3c](https://github.com/kognitos/kognitos-node/commit/59b6e3cb2e897471cf352ca8ed6e26706fb42f91))

# Changelog

All notable changes to this project will be documented in this file.

This project adheres to [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-03-09

### Added

- Initial SDK release
- Resource clients: organizations, workspaces, automations, runs, agents, books, connections, files, exceptions, triggers, analytics
- Automatic snake_case/camelCase key conversion for requests and responses
- Retry with exponential backoff and jitter for transient failures (5xx, 408, 429)
- Request timeouts via AbortController
- Rate limit handling with Retry-After header support
- Async pagination via `autoPaginate()` and `collectAll()` helpers
- NDJSON streaming with auto-reconnect for agent events
- Error hierarchy: `KognitosError`, `ApiError`, `AuthenticationError`, `NotFoundError`, `RateLimitError`, `ConnectionError`, `TimeoutError`
- Full TypeScript types generated from OpenAPI spec with `CamelCaseKeys<T>` conversion
- Dual CJS/ESM output with TypeScript declarations
- Zero runtime dependencies
