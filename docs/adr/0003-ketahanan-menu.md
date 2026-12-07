# ADR 0003 ? Timeout, retry, breaker, dan cache berumur terbatas

- Status: diterima
- Konteks: mematikan Service A tidak boleh membuat Service B ikut gagal. Request harus dibatasi waktu dan pemulihan dapat didemokan.
- Keputusan: timeout per attempt 700 ms, dua attempt, backoff 100 ms. Dua request gagal membuka breaker selama 5 detik. Pada half-open, satu probe mengecek pemulihan; keberhasilan menutup breaker. Respons bisnis 404/409 tidak di-retry sebagai kegagalan infrastruktur.
- Fallback: snapshot menu yang terakhir berhasil divalidasi dapat dipakai maksimal 300000 ms. Respons order memuat `validation_source: cache` dan `degraded: true`. Tanpa cache segar, kembalikan Problem Details 503. Ini membatasi penggunaan harga/ketersediaan yang tertinggal.
- Konsekuensi: harga/ketersediaan dapat stale hingga 5 menit; tidak cocok sebagai jaminan stok atau pembayaran nyata. Cache tidak menggantikan otorisasi. Operasi stok, reservasi, dan harga final perlu protokol tambahan untuk sistem produksi.
- Bukti: test retry/open/half-open/recovery, test timeout HTTP sebenarnya, test cache habis, serta stop/start menu dalam integrasi Compose.
