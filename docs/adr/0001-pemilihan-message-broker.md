# ADR 0001 ? RabbitMQ dan transactional outbox

- Status: diterima
- Konteks: PDF mewajibkan broker untuk event B ke C. Order harus tetap tersimpan ketika broker bermasalah, dan replay tidak boleh menggandakan notifikasi.
- Keputusan: RabbitMQ topic exchange durable `kantinkampus.events`; routing key `order.created`; durable queue `notifications.order-created`; persistent message dengan publisher confirm. Order dan event disimpan dalam satu transaksi SQLite. Worker mengirim outbox berulang sampai broker memberi confirm.
- Konsumen: simpan ID event dan notifikasi dalam transaksi yang sama, lalu manual ack. Redelivery event ID yang sama di-ack tanpa insert kedua. Event gagal dikirim ke exchange `kantinkampus.dead` dan queue `notifications.dead` untuk pemeriksaan.
- Alternatif: Redis Streams, Kafka, dan NATS memenuhi PDF, tetapi RabbitMQ dipilih karena alur queue/ack dan halaman manajemen mudah didemokan.
- Konsekuensi: pengiriman at-least-once; crash setelah confirm sebelum menandai outbox dapat menimbulkan redelivery. Deduplikasi consumer diperlukan. DLQ belum memiliki retry terjadwal atau UI replay; operator perlu memeriksa penyebab sebelum replay. Satu publisher per SQLite database dipakai pada deployment demo.
- Bukti: test rollback order/outbox, deduplikasi konsumen, dan integrasi outage broker.
