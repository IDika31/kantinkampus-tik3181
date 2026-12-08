# KantinKampus - Tugas Akhir TIK3181

[![CI](https://github.com/IDika31/kantinkampus-tik3181/actions/workflows/ci.yml/badge.svg)](https://github.com/IDika31/kantinkampus-tik3181/actions/workflows/ci.yml)

Aplikasi pemesanan makanan kantin dengan **tiga service Node.js 24 / Express 5**, tiga database SQLite terpisah, REST, event RabbitMQ, dan tracing OpenTelemetry ke Jaeger.

**Kelompok: Andika-Ezra-Fadhlan (nomor kelompok resmi: belum ditentukan).** Kontribusi aktual diperiksa melalui commit dan pull request masing-masing anggota.

| Anggota | NIM | Tanggung jawab |
| --- | --- | --- |
| ANDIKA PRATAMA PUTRA NUGRAHA | 240211060019 | Koordinasi, arsitektur, backend order-service, integrasi REST |
| EZRA MIGHTY LUMENTUT | 240211060032 | Keamanan, otorisasi, pengujian dan QA |
| FADHLAN ADREVY SYAWAL | 240211060034 | DevOps, observabilitas, dokumentasi dan evaluasi |

Tema: **KantinKampus**, pilihan 1 pada PDF TIK3181.

```mermaid
flowchart LR
    U[Pengguna / Swagger UI] -->|Login JWT; buat / baca / ubah pesanan| B[order-service :3002]
    U -->|Katalog; admin mengubah menu| A[menu-service :3001]
    B -->|REST + timeout + retry + breaker; correlation ID| A
    A --- DA[(menu.sqlite)]
    B --- DB[(order.sqlite + outbox)]
    B -->|order.created + publisher confirm| R[RabbitMQ]
    R -->|manual ack + deduplikasi| C[notification-service :3003]
    C --- DC[(notification.sqlite)]
    U -->|JWT; baca notifikasi| C
    A -. OTLP .-> J[Jaeger :16686]
    B -. OTLP .-> J
    C -. OTLP .-> J
```

## Menjalankan - 5 langkah

Prasyarat aplikasi: Git dan Docker Engine/Compose aktif (Linux container). Node.js 24.12+ dibutuhkan untuk menjalankan test di host. Windows memerlukan WSL 2 dan Virtual Machine Platform yang aktif setelah restart.

1. Clone: `git clone https://github.com/IDika31/kantinkampus-tik3181.git`, lalu `cd kantinkampus-tik3181`.
2. Jalankan: `docker compose up --build -d --wait` (atau `docker compose up` untuk log langsung). Tidak perlu menyalin `.env` untuk demo awal.
3. Lihat akun demo: `docker compose exec order-service node tools/credentials.mjs`. Username **mahasiswa** (role user) dan **admin** (role admin); password unik dibuat otomatis, bukan disimpan di Git. Kredensial broker juga ditampilkan oleh perintah ini.
4. Buka Swagger [order](http://localhost:3002/docs), [menu](http://localhost:3001/docs), [notification](http://localhost:3003/docs), dan [Jaeger](http://localhost:16686). Login di `/api/v1/auth/login`, salin `access_token` ke tombol **Authorize**, lalu buat pesanan.
5. Periksa `docker compose ps`; bila Node tersedia, jalankan `npm ci`, `npm run lint`, `npm test`, dan `npm run test:integration`. Matikan dengan `docker compose down` (data tetap tersimpan di named volumes).

**Secret:** `.env.example` berisi nama konfigurasi tanpa nilai rahasia. `init-secrets` membuat secret acak dalam volume `runtime-secrets`. `.env` opsional hanya dipakai pada inisialisasi pertama; mengganti nilainya tidak otomatis merotasi akun/database yang sudah ada. Lihat [quickstart](docs/quickstart.md).

## Endpoint utama

| Service | Endpoint | Akses |
| --- | --- | --- |
| order-service | `POST /api/v1/auth/login`, `GET /api/v1/auth/me` | Login publik; profil bertoken |
| order-service | `POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/:id` | JWT; user hanya pesanan sendiri |
| order-service | `PATCH /api/v1/orders/:id/status` | Admin; user boleh membatalkan created miliknya |
| order-service | `GET /api/v1/resilience` | Admin |
| menu-service | `GET /api/v1/menus`, `GET /api/v1/menus/:id` | Publik |
| menu-service | `PATCH /api/v1/menus/:id` | Admin |
| menu-service | `GET /internal/menus/:id` | Token antar-service |
| notification-service | `GET /api/v1/notifications` | JWT; user hanya notifikasi sendiri |
| Semua service | `GET /health`, `GET /docs`, `GET /openapi.json` | Publik |

Harga dalam rupiah integer. Status: `created -> preparing -> ready -> completed`; `created/preparing -> cancelled`. Create menerima `Idempotency-Key`. Semua error API memakai Problem Details RFC 9457.

## Ketahanan dan batas lingkup

Panggilan menu memiliki timeout 700 ms, maksimal dua percobaan, jeda retry 100 ms, dan breaker terbuka setelah dua permintaan gagal. Setelah 5 detik, satu probe menguji pemulihan. Cache menu maksimal 5 menit memungkinkan create terdegradasi (`degraded: true`, `validation_source: cache`). Tanpa cache segar, respons 503 yang jelas dikembalikan. Harga/ketersediaan cache dapat tertinggal; proyek demo ini belum mengelola stok atau pembayaran nyata.

Order dan event outbox disimpan atomik. Publisher mengulang pengiriman ketika broker pulih. Pengiriman bersifat **at-least-once**, dengan event ID unik, konsumen idempoten, manual ack, dan dead-letter queue untuk pesan gagal. Health database tetap melayani ketika broker putus; status dependensi menjadi `degraded`.

## Dokumentasi

- [Quickstart dan contoh PowerShell](docs/quickstart.md)
- [Pemetaan persyaratan PDF](docs/persyaratan.md)
- [OpenAPI gabungan](docs/api/openapi.yaml), [menu](docs/api/menu-service.yaml), [order](docs/api/order-service.yaml), [notification](docs/api/notification-service.yaml)
- [AsyncAPI 3.0](docs/api/asyncapi.yaml)
- [Katalog error](docs/errors.md)
- [ADR 0001: broker dan outbox](docs/adr/0001-pemilihan-message-broker.md)
- [ADR 0002: autentikasi](docs/adr/0002-strategi-autentikasi.md)
- [ADR 0003: cache dan circuit breaker](docs/adr/0003-ketahanan-menu.md)
- [Evaluasi ISO/IEC 25010](docs/evaluasi.md)
- [Bukti pengujian dan observabilitas](docs/bukti/README.md)
- [Skenario demo 10 menit](docs/demo.md), [slide PDF](docs/slide.pdf), [daftar bukti & observabilitas](docs/bukti/README.md) (video cadangan dibuat dengan `node tools/record-demo.mjs` ketika `ffmpeg` tersedia)
- [Laporan uji quickstart Fadhlan](docs/bukti/quickstart-fadhlan.md)
- [Catatan penggunaan AI](docs/penggunaan-ai.md)
- [Panduan kontribusi](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Berkas presentasi dan status validasi

File presentasi: [ProjectABS2026-KelompokAndikaEzraFadhlan-KantinKampus.pdf](ProjectABS2026-KelompokAndikaEzraFadhlan-KantinKampus.pdf) (ganti bagian nama kelompok setelah nomor kelompok resmi ditentukan). File yang sama tersedia di [docs/slide.pdf](docs/slide.pdf). Repository publik dapat diakses dosen tanpa undangan.

Status pengujian beserta lingkungan dan bukti aktual tercatat di [laporan validasi](docs/bukti/validasi.md) dan [laporan quickstart Fadhlan](docs/bukti/quickstart-fadhlan.md). Hasil runner CI dan pengujian lokal dicatat terpisah beserta kendala masing-masing.
