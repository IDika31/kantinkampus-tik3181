# Evaluasi ISO/IEC 25010

Evaluasi terhadap karakteristik kualitas perangkat lunak untuk lingkup tugas, bukan sertifikasi ISO. Bukti dan angka pengujian berada pada file hasil aktual. Hasil runner CI dibedakan dari pengujian laptop anggota.

| Karakteristik | Skenario / indikator | Bukti | Keterbatasan dan rencana perbaikan |
| --- | --- | --- | --- |
| Functional suitability | Create/list/detail/update status; validasi menu REST dan event menghasilkan notifikasi | services/*/test/; bukti/integration-results.json | Belum ada stok/pembayaran; tambahkan bila scope diperluas |
| Reliability | Timeout HTTP, retry, breaker, fallback, pemulihan A, outage broker, transaksi rollback dan deduplikasi | test/resilience.test.mjs; test/notification.test.mjs; bukti/integration-results.json | Cache harga/ketersediaan bisa stale 5 menit; definisikan validasi final sebelum pembayaran |
| Security | JWT user/admin, role/ownership, penolakan 401/403, hash scrypt, secret eksternal, validasi input dan rate limit | services/order-service/test/order.test.mjs; services/menu-service/test/menu.test.mjs; bukti/integration-results.json | Belum ada revocation/TLS eksternal; rencanakan OIDC dan rotasi secret |
| Maintainability | Lint, 21 test awal, kontrak tervalidasi, ADR, tiga service berbatas domain | bukti/unit-tests.txt; workflow CI; docs/api/; docs/adr/ | Kode bersama masih satu repo; perubahan kontrak perlu review lintas service |
| Portability | Compose membangun image dan menjalankan tiga service/broker dengan storage terpisah | workflow compose-integration; bukti/integration-results.json | Validasi quickstart pada laptop anggota lain masih harus dilakukan dan dicatat |

Jumlah test, jumlah skenario integrasi yang lulus, tanggal, durasi dan environment harus dibaca dari `bukti/unit-tests.txt` serta `bukti/integration-results.json`. Ketiadaan bukti bukan hasil lulus. Tidak ada angka throughput, uptime, atau uji beban yang diklaim tanpa pengukuran.
