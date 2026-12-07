# Pemetaan persyaratan PDF TIK3181

Sumber: `Tugas Akhir Kelompok ? Aplikasi Berorientasi Service (TIK3181).pdf` yang diberikan pada workspace. Domain KantinKampus menggunakan pola B menerima order, memanggil A lewat REST, lalu menerbitkan event ke C.

| Butir wajib | Implementasi / bukti |
| --- | --- |
| Tiga service dan storage masing-masing | services/menu-service, order-service, notification-service; tiga named volume SQLite |
| Minimal 4 endpoint B dan 2 endpoint A | Create/list/detail/update status order; list/detail/update menu |
| REST B ? A | MenuClient memanggil GET /internal/menus/:id |
| Event lewat broker B ? C | order.created melalui RabbitMQ, bukan pemanggilan HTTP pengganti |
| Timeout, retry, breaker atau fallback | MenuClient, test resilience, integrasi stop/start service |
| Login token; minimal dua role; secret eksternal | JWT user/admin; scrypt; runtime secret volume; .env.example |
| Error RFC 9457 | shared/http.mjs; docs/errors.md; test API |
| Satu perintah Compose dan health check | compose.yaml; Dockerfile setiap service |
| CI lint + minimal 3 test setiap push | .github/workflows/ci.yml; test Node.js |
| Log JSON + correlation ID antar-service | shared/telemetry.mjs; correlation-logs.jsonl hasil integrasi |
| Trace B ? A di Jaeger/sejenis | OpenTelemetry REST + event; trace.json dan screenshot hasil uji |
| OpenAPI 3.x + AsyncAPI 3.x | docs/api/*.yaml |
| README, quickstart, katalog error, changelog, minimal 2 ADR | README.md; docs/quickstart.md; docs/errors.md; CHANGELOG.md; docs/adr/ |
| Evaluasi minimal 4 karakteristik ISO/IEC 25010 | docs/evaluasi.md; tautkan bukti dan rencana perbaikan |
| Slide PDF maksimal 10; slide terakhir tautan repo | docs/slide.pdf; nama file Classroom sesuai nomor kelompok |
| Video cadangan maksimal 5 menit | docs/bukti/demo-cadangan.mp4; hasil rekaman sistem aktual |
| Nama/NIM/peran 3?4 anggota | Awal README; kelompok ini 3 anggota |
| Catatan bantuan AI penting | docs/penggunaan-ai.md |
| Release v1.0.0 | CHANGELOG.md dan tag Git setelah validasi |
| Quickstart dicoba laptop anggota lain | Harus dilakukan anggota; jangan klaim sebelum diuji |
| Kontribusi individu: commit, PR, review dan penguasaan | CONTRIBUTING.md dan prompt kontribusi anggota |

Nilai tambah yang sudah direncanakan: pagination/filter list, idempotensi create dan consumer, dead-letter queue, validasi skema, rate limit login, DNS Compose konsisten, serta image dibangun dalam job integrasi CI. Fitur tambahan tidak menggantikan butir wajib. Satu tema paling banyak dua kelompok; konfirmasi ketersediaan tema dengan kelas. Nomor kelompok belum diketahui.
