# Rencana demo dan presentasi

Durasi sesuai PDF: **10 menit demo + 5 menit tanya jawab**. Semua anggota hadir dan menyampaikan minimal satu bagian. Pembagian ini merupakan rencana yang harus dilatih, bukan catatan kegiatan yang sudah terjadi.

| Menit | Penanggung jawab | Aksi dan bukti |
| --- | --- | --- |
| 0?1 | Andika | Domain KantinKampus dan diagram 3 service / 3 storage / broker |
| 1?3 | Fadhlan | Jalankan Compose dari clone bersih; tunjukkan health check |
| 3?5 | Andika | Login, create order, REST B ? A, event B ? C dan notifikasi |
| 5?6 | Ezra | Request tanpa token dan role salah; 401/403 Problem Details |
| 6?8 | Andika | Warm cache, matikan menu, retry/fallback/breaker, hidupkan kembali dan lihat pulih |
| 8?9 | Fadhlan | Trace Jaeger lintas B/A dan log berkorelasi |
| 9?10 | Ezra & Fadhlan | OpenAPI, satu ADR, ringkasan evaluasi dan keterbatasan |
| 10?15 | Semua | Jawab pertanyaan dosen tentang bagian mana pun |

Siapkan password/token hanya dalam variabel lokal. Jangan menampilkan password di slide/video. Demo dimulai dari repository yang dikumpulkan. Gunakan Idempotency-Key baru untuk order baru agar replay tidak disalahartikan sebagai kegagalan.

`npm run test:integration` menjalankan skenario otomatis termasuk gangguan broker/A, sedangkan `node tools/record-demo.mjs` merekam API demo aktual serta Jaeger ke video cadangan. Chromium Playwright dan ffmpeg diperlukan untuk pembuatan video, bukan untuk menjalankan aplikasi. Video maksimal 5 menit digunakan hanya saat gangguan teknis di luar kendali kelompok sebagaimana PDF; lakukan latihan langsung setidaknya sekali di laptop lain.

Nomor kelompok perlu diisi setelah resmi diketahui. File Classroom: ProjectABS2026-KelompokBelumDitentukan-KantinKampus.pdf; ganti penanda sebelum mengumpulkan.
