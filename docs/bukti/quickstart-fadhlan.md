# Laporan Uji Quickstart & Observabilitas — Fadhlan

- **Penguji:** FADHLAN ADREVY SYAWAL (NIM `240211060034`)
- **Identitas Git:** `fadhsy <fadhlansyawal026@student.unsrat.ac.id>`
- **Branch kerja:** `review/deployment-docs`
- **Commit baseline yang diuji:** `816344e`
- **Tanggal pengujian:** 8 Desember 2026 (`2026-12-08T05:32Z`–`05:58Z` / 13:32–14:05 WITA)

## Lingkungan Pengujian Aktual

- **Sistem operasi:** Microsoft Windows (`Microsoft Windows 10.0.26300`, `win32`), WSL 2 aktif (`docker-desktop`, versi 2)
- **Docker:** Docker Desktop `4.92.0 (240144)`, Docker Client & Engine `29.8.0` (`linux/amd64`), Docker Compose `v5.5.1`
- **Node.js & npm (host):** `v25.2.1` / `11.6.2` *(catatan: `package.json` mensyaratkan `>=24.12.0 <25` sehingga muncul warning `EBADENGINE` saat `npm ci`; container service memakai `node:24-bookworm-slim`)*
- **Alat tambahan yang tidak terpasang di host:** `gh` CLI, `ffmpeg`

## Langkah Quickstart yang Dijalankan dari Clone Bersih

1. Clone repository ke folder bersih: `git clone https://github.com/IDika31/kantinkampus-tik3181.git` dan buat branch `review/deployment-docs`.
2. Pastikan Docker Desktop berjalan dengan WSL 2 (`docker version` menampilkan bagian Client dan Server).
3. Validasi konfigurasi dan naikkan stack:
   - `docker compose config --quiet` (exit `0`)
   - `docker compose up --build -d --wait` (exit `0`; `init-secrets` selesai sukses, `menu-service`, `order-service`, `notification-service`, dan `rabbitmq` berstatus `healthy`, `jaeger` berstatus `Up`)
   - `docker compose ps`
4. Periksa kredensial demo lokal tanpa menyalin nilai password/token ke laporan:
   - `docker compose exec -T order-service node tools/credentials.mjs` (exit `0`, menampilkan akun `mahasiswa`, `admin`, dan broker `kantin`).
5. Jalankan pemeriksaan host:
   - `npm ci` (404 paket terpasang, exit `0`)
   - `npm run lint` (exit `0`)
   - `npm test` (21 lulus, 0 gagal)
   - `node tools/validate-contracts.mjs` (4 kontrak OpenAPI + AsyncAPI `3.0.0` valid)
   - `npm run test:integration` (14 skenario Docker Compose lulus, 0 gagal; tersimpan di [integration-results.json](integration-results.json))
6. Uji lanjutan Fase 4–6 (persistensi, keamanan 401/403, ketahanan outage/recovery `menu-service` & `rabbitmq`, deduplikasi & DLQ, serta ekspor trace/log berkorelasi) ke [fase5-verification.json](fase5-verification.json).

## Ringkasan Hasil Pengujian

| Pemeriksaan | Hasil | Catatan & Bukti |
| --- | --- | --- |
| Compose build, health check & persistensi `down`/`up` | Lulus (`5` order & `5` notifikasi bertahan) | 5 named volume terpisah (`menu-data`, `order-data`, `notification-data`, `broker-data`, `runtime-secrets`) |
| Lint ESLint & Unit/HTTP Test | Lulus (`21/21`) | [unit-tests.txt](unit-tests.txt) |
| Validasi Kontrak OpenAPI & AsyncAPI | Lulus (`4` OpenAPI + `1` AsyncAPI `3.0.0`) | `node tools/validate-contracts.mjs` |
| Integrasi Compose End-to-End | Lulus (`14/14`) | [integration-results.json](integration-results.json) |
| Verifikasi REST, Event, Keamanan & Ketahanan | Lulus (`9/9` skenario) | [fase5-verification.json](fase5-verification.json) |
| Trace Jaeger & Log JSON Berkorelasi | Lulus (`6` span lintas 3 service, `5` baris log) | `X-Correlation-ID`: `fadhlan-obs-1796709468433`, `trace_id`: `538f9bfbc9daacbf2ed38f694de53955` ([trace.json](trace.json), [correlation-logs.jsonl](correlation-logs.jsonl), [jaeger-trace.png](jaeger-trace.png)) |

## Hambatan Nyata yang Ditemui

1. **Docker Desktop belum aktif saat awal sesi:** `docker version` awalnya gagal mengakses `//./pipe/dockerDesktopLinuxEngine`. Setelah Docker Desktop dijalankan dengan backend WSL 2 (`docker-desktop`), seluruh stack berjalan tanpa kendala.
2. **Versi Node.js host (`v25.2.1`):** `npm ci` mengeluarkan warning `EBADENGINE` terhadap constraint `>=24.12.0 <25`, meski seluruh test dan validasi kontrak di host lulus. Runtime container tetap memakai Node.js 24 (`node:24-bookworm-slim`).
3. **GitHub Actions pada repo upstream:** Run `47820627812` dan `47823016280` pada `IDika31/kantinkampus-tik3181` gagal sebelum runner dimulai karena akun pemilik repo terkunci masalah billing (`The job was not started because your account is locked due to a billing issue.`).
4. **Video cadangan (`demo-cadangan.mp4`):** `ffmpeg` belum terpasang di perangkat pengujian Windows ini sehingga perekaman MP4 lewat `tools/record-demo.mjs` belum dijalankan pada sesi ini.
5. **Uji perangkat anggota lain:** Pengujian ini dilakukan oleh Fadhlan pada perangkatnya sendiri; uji quickstart di laptop anggota lain yang tidak menulis konfigurasi (atau saat presentasi) tetap perlu dicatat terpisah bila belum dilakukan.
