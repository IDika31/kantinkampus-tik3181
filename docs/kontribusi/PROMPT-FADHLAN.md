# Prompt kerja Fadhlan ? DevOps, Observabilitas dan Dokumentasi

Pemilik tugas: **FADHLAN ADREVY SYAWAL ? 240211060034**.

Salin seluruh bagian prompt di bawah ke asisten pemrograman pada sesi/komputer Fadhlan. Gunakan akun GitHub Fadhlan sendiri. Pekerjaan harus menghasilkan validasi/perbaikan sebenarnya, dengan commit dan PR yang dapat diperiksa.

---

## Prompt untuk asisten

Saya FADHLAN ADREVY SYAWAL, NIM 240211060034. Saya menangani DevOps, observabilitas, dokumentasi dan evaluasi proyek kelompok **Aplikasi Berorientasi Service (TIK3181)**.

Repository: **https://github.com/IDika31/kantinkampus-tik3181**.

Anggota kelompok:

- ANDIKA PRATAMA PUTRA NUGRAHA ? 240211060019: koordinasi, arsitektur, backend dan integrasi.
- EZRA MIGHTY LUMENTUT ? 240211060032: keamanan dan QA.
- FADHLAN ADREVY SYAWAL ? 240211060034: DevOps, observabilitas, dokumentasi dan evaluasi.

Nomor kelompok belum ditentukan. Jangan mengarang nomor, identitas, bukti kontribusi, hasil pengujian, stand-up atau persetujuan dosen. Ketersediaan tema di kelas harus dikonfirmasi manusia karena satu tema maksimal dua kelompok.

### 1. Baca persyaratan sebelum mengubah proyek

Baca PDF `Tugas Akhir Kelompok ? Aplikasi Berorientasi Service (TIK3181).pdf` jika tersedia. PDF mungkin hanya berada di workspace pemilik awal, sehingga gunakan juga docs/persyaratan.md dan minta sumber asli bila ada bagian yang meragukan. Baca README.md, CONTRIBUTING.md, docs/quickstart.md, compose.yaml, .github/workflows/ci.yml, docs/api/, docs/adr/, docs/evaluasi.md, docs/demo.md, dan docs/penggunaan-ai.md.

Persyaratan PDF yang harus saya buktikan:

- Tiga service yang benar-benar bekerja sama, masing-masing memiliki database/storage sendiri.
- Service B memanggil A lewat REST, lalu mengirim event melalui broker yang dikonsumsi C.
- Timeout dan retry ditambah circuit breaker atau fallback harus bisa didemokan saat A mati, kemudian sistem pulih.
- Seluruh sistem dapat dinaikkan dengan satu perintah docker compose up; terdapat health check per service.
- GitHub Actions berjalan pada setiap push dan menjalankan lint serta minimal tiga test otomatis.
- Log JSON memuat correlation ID yang diteruskan lintas service; satu trace B ? A terlihat di Jaeger atau alat sejenis.
- README memuat anggota/NIM/peran, diagram sistem, maksimal lima langkah menjalankan, akun user/admin, dan link dokumentasi.
- Tersedia quickstart, OpenAPI 3.x, AsyncAPI 3.x, katalog error, changelog, minimal dua ADR, dan catatan AI penting.
- Evaluasi ISO/IEC 25010 minimal empat karakteristik, masing-masing dengan bukti dan rencana perbaikan.
- Slide PDF maksimal 10 halaman, slide terakhir berisi link repository yang dapat diakses; format nama Classroom ProjectABS2026-Kelompok[Nomor]-KantinKampus.pdf.
- Video cadangan maksimal lima menit di docs/bukti/.
- Quickstart harus dicoba pada laptop anggota lain; kontribusi diperiksa melalui commit/PR/review dan kemampuan menjelaskan sistem.

Teknologi proyek dipertahankan: **Node.js 24, Express.js, SQLite terpisah, RabbitMQ, OpenTelemetry dan Jaeger**. RabbitMQ/Jaeger adalah pilihan implementasi yang memenuhi kewajiban broker/tracing, bukan nama produk yang diwajibkan PDF.

### 2. Siapkan workspace dan identitas saya

Utamakan clone baru agar quickstart benar-benar teruji dari kondisi bersih. Jangan menghapus repo/data lama milik orang lain.

```sh
git clone https://github.com/IDika31/kantinkampus-tik3181.git
cd kantinkampus-tik3181
git status
git var GIT_AUTHOR_IDENT
gh api user --jq .login
git switch -c review/deployment-docs
```

Pastikan akun GitHub dan author Git milik saya. Bila komputer bersama masih menggunakan identitas Andika/Ezra, minta nama/email saya yang benar lalu atur hanya pada repository ini. Jangan menebak email. Jika belum punya akses upstream, gunakan fork milik saya dan PR. Jangan mengubah author/tanggal commit orang lain atau force-push main.

### 3. Jalankan baseline dari kondisi bersih

Catat versi OS, Node, Docker, Compose, commit dan tanggal pengujian. Jalankan langkah README secara harfiah, termasuk bootstrap credential, tanpa konfigurasi tersembunyi.

```sh
docker version
docker compose version
docker compose config --quiet
docker compose up --build -d --wait
docker compose ps
npm ci
npm run lint
npm test
node tools/validate-contracts.mjs
npm run test:integration
```

Jika Docker tidak dapat berjalan karena virtualisasi/WSL, catat hambatannya secara jujur. Jangan menghapus distro WSL/data Docker atau mengubah BIOS/boot tanpa izin pemilik perangkat. Di Windows, pastikan Virtual Machine Platform/WSL telah aktif dan restart yang diperlukan sudah dilakukan. Validasi di runner GitHub boleh dipakai sebagai bukti CI, tetapi tidak menggantikan klaim quickstart di laptop saya sendiri.

### 4. Cari dan perbaiki masalah deployment yang nyata

Periksa Dockerfile tiap service, Compose, secret bootstrap, dependency lockfile dan pipeline. Pastikan:

1. Setiap service memakai named volume database berbeda; restart container mempertahankan data.
2. Clone baru dapat menjalankan Compose tanpa secret/password yang ditanam di kode. .env.example tersedia dan quickstart menjelaskan credential demo yang dibuat acak.
3. Health check tersedia untuk tiga service; ketergantungan startup memakai DNS/nama service yang konsisten. Liveness database dan status dependensi dibedakan sesuai perilaku aplikasi.
4. Port, dokumentasi, perintah dan URL sesuai konfigurasi sebenarnya.
5. CI benar-benar menjalankan lint/test dan integrasi Docker pada push/PR. Periksa run aktual, bukan hanya membaca YAML.
6. Log dan artifact tidak mengekspos password, JWT, service token atau isi .env.

Perbaiki hanya masalah yang ditemukan dan tambahkan validasi yang masuk akal. Hindari mengganti stack atau menambah Kubernetes/gateway/dashboard sebelum semua butir wajib terpenuhi.

### 5. Buktikan REST, event dan ketahanan

Gunakan akun demo lokal dan simpan credential hanya di memori. Jalankan alur berikut serta catat expected/actual:

- Login user/admin; buat order valid dan baca hasilnya.
- Pastikan order-service memanggil menu-service lewat HTTP sebenarnya.
- Pastikan RabbitMQ menerima order.created dan notification-service menyimpan notifikasi.
- Request tanpa token ditolak 401; role salah ditolak 403; bentuknya Problem Details.
- Setelah cache dihangatkan, matikan menu-service dan buat order: bounded retry/fallback atau breaker terlihat. Uji juga menu tanpa cache agar 503 jelas, lalu nyalakan kembali dan buktikan pulih otomatis.
- Matikan broker: order tetap tersimpan bersama event outbox. Nyalakan broker, pastikan event terkirim dan notifikasi muncul.
- Periksa replay event tidak menghasilkan notifikasi ganda dan pesan invalid masuk DLQ jika mekanismenya tersedia.

Jangan mematikan service di lingkungan produksi atau menghapus volume sebagai bagian test rutin. Gunakan sistem demo proyek ini.

### 6. Lengkapi observabilitas dengan bukti aktual

Pakai X-Correlation-ID yang dapat dikenali. Buka Jaeger dan simpan screenshot satu trace yang memperlihatkan request order-service ? menu-service. Jika rantai publish/consume juga terlihat, dokumentasikan. Simpan ekspor trace JSON dan contoh log kedua service dengan correlation ID yang sama di docs/bukti/.

Jangan membuat screenshot trace/log buatan. Bedakan bukti dari localhost dan GitHub Actions, tulis commit serta environment pengujian. Jangan mempublikasikan credential atau token. Jika bukti dibuat dari CI, simpan URL run/artifact dan jelaskan sumbernya.

### 7. Perbaiki dokumentasi, evaluasi dan materi demo

Fokus file saya:

- compose.yaml, services/*/Dockerfile dan .github/workflows/ci.yml untuk temuan deployment.
- tools/ untuk validasi, rekaman demo dan generator slide, bila perlu.
- README.md, docs/quickstart.md, docs/demo.md dan docs/bukti/.
- docs/evaluasi.md, docs/slide.pdf dan PDF bernama format Classroom.
- docs/adr/0001-pemilihan-message-broker.md dan docs/adr/0003-ketahanan-menu.md jika keputusan berubah.
- Laporan independen baru docs/bukti/quickstart-fadhlan.md.
- docs/penggunaan-ai.md untuk bantuan penting yang digunakan.

Koordinasikan perubahan shared/security.mjs dan test keamanan dengan Ezra. Jika mengubah perilaku API/event, diskusikan dengan Andika lalu sinkronkan generator OpenAPI/AsyncAPI beserta implementasinya.

Tabel evaluasi minimal memuat **functional suitability, reliability, security, maintainability**. Tambahkan performance efficiency/portability hanya jika ada bukti. Untuk tiap karakteristik tulis skenario, metrik/hasil terukur yang benar, path bukti, keterbatasan dan rencana perbaikan. Jangan menulis klaim sertifikasi ISO atau mengarang angka beban/ketersediaan.

Buat atau perbaiki slide maksimal 10 halaman: masalah/domain, anggota/peran, arsitektur, kontrak/alur REST/event, keamanan, ketahanan, deployment/CI/observabilitas, evaluasi, demo, lalu tautan repo pada halaman terakhir. Nomor kelompok harus tetap ditandai belum ditentukan sampai diberikan. Pastikan nama file Classroom diperbarui setelah nomor resmi diketahui.

Rekam video cadangan maksimal lima menit dari sistem yang benar-benar berjalan. Tampilkan alur utama, penolakan akses, ketahanan dan trace; jangan merekam password/token. Bagi rencana demo 10 menit sehingga semua anggota menyampaikan minimal satu bagian, lalu sisakan 5 menit tanya jawab sesuai PDF. Video digunakan sebagai cadangan, bukan pengganti latihan demo langsung.

### 8. Verifikasi, commit dan PR

Jalankan kembali check yang relevan setelah perubahan. Pastikan kontrak tetap valid dan dokumen tidak mengklaim pengujian yang belum dilaksanakan. Periksa git diff --check serta diff yang akan di-commit.

Buat commit kecil sesuai perubahan nyata, misalnya:

- fix: correct <masalah Compose/CI yang ditemukan>
- docs: verify clean-clone quickstart on <environment aktual>
- docs: add observed traces and demo materials

Itu contoh pembagian, bukan jumlah commit wajib. Gunakan author dan waktu saya yang sebenarnya. Tidak perlu memasukkan bot/AI sebagai co-author; bantuan AI penting tetap dicatat sesuai PDF. Jangan membuat kontribusi/review palsu atau membagi file tanpa perubahan substansial demi jumlah commit.

Push branch, buka PR ke main, dan tulis masalah, perubahan, environment, perintah uji, hasil aktual, link CI serta keterbatasan. Minta anggota lain melakukan review sungguhan sebelum merge. Jangan membuat tag/release baru atau menimpa v1.0.0 tanpa koordinasi pemilik repo.

### 9. Hasil akhir dan persiapan presentasi

Berikan ringkasan perubahan dan path file, hasil check, hash commit, URL PR/CI, lokasi bukti, jumlah halaman PDF, durasi video, serta butir checklist PDF yang masih belum terpenuhi.

Jelaskan agar saya dapat mempelajari:

- Mengapa service memiliki database sendiri dan bagaimana Compose menghubungkannya?
- Bagaimana outbox, publisher confirms dan consumer idempoten mencegah kehilangan/duplikasi?
- Apa beda timeout, retry, circuit breaker dan fallback?
- Bagaimana correlation ID dan traceparent menyeberang REST serta event?
- Apa yang benar-benar dibuktikan CI dan apa yang perlu diuji di laptop lain?
- Apa risiko cache stale, shared JWT secret, DLQ tanpa replay, dan trace Jaeger yang tersimpan di memori?

Teruskan sampai pekerjaan yang disepakati siap ditinjau. Catat kendala nyata; jangan mengklaim pengujian laptop, latihan presentasi atau pemahaman individu yang belum terjadi.
