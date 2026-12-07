# ADR 0002 - JWT dan otorisasi user/admin

- Status: diterima
- Konteks: endpoint pengubah data wajib bertoken dan terdapat minimal dua peran. Secret tidak boleh ditulis di kode/repository.
- Keputusan: login terpusat di order-service menghasilkan JWT HS256, issuer `kantinkampus`, audience `kantinkampus-services`, masa berlaku satu jam. Semua service memverifikasi algoritma, signature, expiry, issuer, audience dan role. Password disimpan sebagai hash scrypt dengan salt acak. User hanya membaca order/notifikasi miliknya dan membatalkan order created miliknya; admin mengubah menu dan status pesanan.
- Antar-service: endpoint internal menu memakai service token terpisah dan perbandingan timing-safe. Header ini tidak diberikan kepada browser.
- Secret: bootstrap membuat nilai acak dalam volume runtime yang hanya dipasang pada container terkait. `.env.example` hanya berisi nama/placeholder. Akun demo dan broker dilihat melalui perintah lokal; output tidak masuk bukti atau Git. Semua port host dibatasi ke loopback.
- Alternatif: server identitas/OIDC cocok untuk produksi tetapi menambah layanan di luar fokus tugas. JWT asimetris memungkinkan pemisahan issuer/verifier lebih kuat dan menjadi rencana peningkatan.
- Konsekuensi: semua verifier yang memegang secret HS256 juga dapat menandatangani token; deployment ini untuk demo lokal. Belum ada refresh token, revocation, TLS eksternal atau rate limit terdistribusi. Login memiliki limit kegagalan per IP di memori proses. Rotasi secret/password database memerlukan migrasi yang terencana.
- Bukti: test autentikasi, role, ownership, expired token, dan penolakan request tanpa token.
