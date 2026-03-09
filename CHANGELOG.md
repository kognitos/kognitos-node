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
