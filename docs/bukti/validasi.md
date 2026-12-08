# Status validasi aktual - 8 Desember 2026

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Lint ESLint | Lulus | `npm run lint` pada `win32` (Node `v25.2.1`, exit `0`) |
| Test Node.js | 21 lulus, 0 gagal | [unit-tests.txt](unit-tests.txt); mencakup HTTP REST lokal, timeout aktual, JWT/role/ownership, transaksi dan deduplikasi |
| OpenAPI | Empat dokumen valid | `node tools/validate-contracts.mjs` (`openapi`, `menu-service`, `order-service`, `notification-service`) |
| AsyncAPI | Versi 3.0.0 valid | `node tools/validate-contracts.mjs` |
| Docker Compose config & build | Valid dan semua service sehat | `docker compose config --quiet` & `docker compose up --build -d --wait` (`win32 / Docker Desktop 4.92.0`, Compose `v5.5.1`) |
| Integrasi Compose lokal | 14 lulus, 0 gagal | [integration-results.json](integration-results.json) & [fase5-verification.json](fase5-verification.json) |
| Trace Jaeger & log berkorelasi | 6 span lintas 3 service, 5 baris log JSON | [trace.json](trace.json), [correlation-logs.jsonl](correlation-logs.jsonl), [jaeger-trace.png](jaeger-trace.png) (`correlation_id: fadhlan-obs-1796709468433`, `trace_id: 538f9bfbc9daacbf2ed38f694de53955`) |
| Slide PDF | 10 halaman; halaman terakhir memuat URL repository | [../slide.pdf](../slide.pdf) & salinan Classroom |
| Uji quickstart oleh anggota | Dilaksanakan oleh Fadhlan (Windows + Docker Desktop) | [quickstart-fadhlan.md](quickstart-fadhlan.md); uji di laptop anggota lain yang tidak menyusun konfigurasi masih dapat ditambahkan terpisah |
| GitHub Actions (repo upstream) | Runner belum memulai job karena akun terkunci billing | [Run 47823016280](https://github.com/IDika31/kantinkampus-tik3181/actions/runs/47823016280) & [Run 47820627812](https://github.com/IDika31/kantinkampus-tik3181/actions/runs/47820627812) |
| Video cadangan MP4 | Belum dibuat (`ffmpeg` belum terpasang di host Windows) | Generator tersedia di [../../tools/record-demo.mjs](../../tools/record-demo.mjs) |

Pesan GitHub Actions pada kedua run di upstream: *"The job was not started because your account is locked due to a billing issue."* Ini adalah kegagalan penyedia runner sebelum langkah kode/test dijalankan. Seluruh verifikasi Compose, integrasi, keamanan, ketahanan, dan observabilitas pada laporan ini dijalankan secara langsung di perangkat lokal Fadhlan (`commit 816344e` pada branch `review/deployment-docs`).
