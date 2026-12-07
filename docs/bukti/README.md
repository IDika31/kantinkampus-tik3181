# Bukti aktual

- `integration-results.json`: skenario Compose, expected/actual melalui assertion, status dan durasi.
- `trace.json`: ekspor trace Jaeger dari satu request lintas service.
- `correlation-logs.jsonl`: log service dengan correlation ID yang sama.
- `jaeger-trace.png`: screenshot trace di Jaeger.
- `demo-cadangan.mp4`: rekaman demo dari API dan trace yang berjalan, maksimal lima menit.
- `unit-tests.txt`: output test Node.js dengan tanggal dan environment.

Bukti integrasi/video dibuat pada runner GitHub Actions bila Docker lokal belum bisa berjalan. Tanggal/environment tersimpan pada JSON dan laporan; bukti runner tidak diklaim sebagai pengujian laptop anggota lain. Trace Jaeger bersifat in-memory, sehingga ID pada screenshot mengacu pada sistem saat pengambilan bukti.

Laporan quickstart independen dan review keamanan anggota ditambahkan setelah benar-benar dikerjakan. Jangan menyimpan token/password atau screenshot credential.
