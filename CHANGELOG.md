# Changelog

Format mengikuti Keep a Changelog. Versi memakai Semantic Versioning.

## [1.0.0] - 2026-12-07

### Added

- Tiga service Node.js/Express untuk menu, pesanan, dan notifikasi dengan storage SQLite independen.
- REST B ke A, timeout/retry/circuit breaker/cache fallback dan idempotency key.
- RabbitMQ order.created, transactional outbox, publisher confirms, manual ack, consumer idempoten dan dead-letter queue.
- JWT user/admin, hash scrypt, validasi skema, rate limit login, Problem Details RFC 9457, dan secret bootstrap eksternal.
- OpenTelemetry, trace Jaeger, log JSON dengan correlation ID, dan health check.
- Docker Compose, Dockerfile tiap service, GitHub Actions lint/test/integrasi.
- OpenAPI/AsyncAPI, quickstart, katalog error, ADR, evaluasi, materi demo dan panduan kontribusi anggota.
