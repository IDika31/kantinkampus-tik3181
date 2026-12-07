# Status validasi aktual - 7 Desember 2026

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Lint ESLint | Lulus | npm run lint pada workspace Windows |
| Test Node.js | 21 lulus, 0 gagal | unit-tests.txt; mencakup HTTP REST lokal, timeout aktual, JWT/role/ownership, transaksi dan deduplikasi |
| OpenAPI | Empat dokumen valid | node tools/validate-contracts.mjs |
| AsyncAPI | Versi 3.0.0 valid | node tools/validate-contracts.mjs |
| Docker Compose config | Valid | docker compose config --quiet |
| Slide PDF | 10 halaman; halaman terakhir memuat URL repository | ../slide.pdf |
| Integrasi Compose lokal | Belum dijalankan; Windows menunggu restart setelah aktivasi Virtual Machine Platform | Docker Desktop tidak memiliki engine aktif sebelum restart |
| GitHub Actions | Runner tidak memulai job karena akun terkunci akibat masalah billing | [Run 47820627812](https://github.com/IDika31/kantinkampus-tik3181/actions/runs/47820627812) |
| Trace Jaeger dan video demo | Belum dibuat; membutuhkan sistem Compose aktif | tools/integration.mjs dan tools/record-demo.mjs menghasilkan bukti aktual setelah Docker berjalan |
| Quickstart pada laptop anggota lain | Belum dilaksanakan | Tidak ada klaim pengujian perangkat lain |

Pesan GitHub: ?The job was not started because your account is locked due to a billing issue.? Ini kegagalan penyedia runner sebelum langkah kode/test dijalankan. Workflow tetap tersedia dan menjalankan lint, test, build image serta integrasi pada setiap push/PR ketika akun dapat menjalankan Actions.

Status ini mencatat hasil yang benar-benar terjadi. Laporan diperbarui setelah pengujian berikutnya, disertai tanggal, lingkungan dan file hasil aktual.
