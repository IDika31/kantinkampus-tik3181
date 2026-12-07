# Katalog error - RFC 9457

Semua error API memakai HTTP status yang sesuai, `Content-Type: application/problem+json`, header `X-Correlation-ID`, dan field `type`, `title`, `status`, `detail`, `instance`, `code`, `correlation_id`. `type` berupa URN stabil `urn:kantinkampus:problem:<kode-kebab-case>`; bukan URL halaman yang harus dibuka.

| HTTP | code | Makna / tindakan |
| --- | --- | --- |
| 400 | INVALID_JSON | Perbaiki sintaks JSON request |
| 401 | TOKEN_REQUIRED | Kirim Authorization Bearer |
| 401 | TOKEN_INVALID | Login lagi; token salah/kedaluwarsa/claim tidak sesuai |
| 401 | LOGIN_FAILED | Username/password salah |
| 401 | SERVICE_TOKEN_INVALID | Periksa secret panggilan internal |
| 403 | ROLE_FORBIDDEN | Operasi memerlukan admin atau melanggar aturan pembatalan user |
| 403 | ORDER_FORBIDDEN | Pesanan milik pengguna lain |
| 404 | NOT_FOUND | Endpoint tidak ada |
| 404 | MENU_NOT_FOUND | Menu tidak ditemukan |
| 404 | ORDER_NOT_FOUND | Pesanan tidak ditemukan |
| 409 | MENU_UNAVAILABLE | Menu dinonaktifkan |
| 409 | IDEMPOTENCY_CONFLICT | Key sama digunakan dengan body berbeda |
| 409 | INVALID_STATUS_TRANSITION | Urutan status tidak diizinkan |
| 413 | PAYLOAD_TOO_LARGE | Maksimal body 32 KiB |
| 422 | VALIDATION_ERROR | Field/body/query tidak sesuai kontrak |
| 429 | LOGIN_RATE_LIMITED | Tunggu Retry-After; 10 login gagal per IP per menit |
| 500 | INTERNAL_ERROR | Kesalahan internal; gunakan correlation ID untuk log |
| 503 | MENU_SERVICE_UNAVAILABLE | Dependensi putus tanpa cache segar; ulangi setelah pulih |

Contoh bentuk (ID akan berbeda pada request sebenarnya):

```json
{"type":"urn:kantinkampus:problem:token-required","title":"Unauthorized","status":401,"detail":"Token Bearer diperlukan","instance":"/api/v1/orders","code":"TOKEN_REQUIRED","correlation_id":"demo-kantin-001"}
```

Outage broker tidak membatalkan transaksi order: event tetap di outbox. Pesan event tidak valid masuk dead-letter queue; ini dicatat sebagai log `event.dead_lettered`, bukan respons HTTP kepada pengguna.
