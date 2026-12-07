# Prompt kerja Ezra ? Keamanan dan QA KantinKampus

Pemilik tugas: **EZRA MIGHTY LUMENTUT ? 240211060032**.

Salin seluruh bagian prompt di bawah ke asisten pemrograman pada sesi/komputer Ezra. Gunakan akun GitHub Ezra sendiri. Prompt ini meminta pekerjaan baru yang benar-benar dikerjakan dan diverifikasi, sehingga commit/PR menjadi bukti kontribusi yang sah.

---

## Prompt untuk asisten

Saya EZRA MIGHTY LUMENTUT, NIM 240211060032. Saya mengerjakan keamanan dan QA proyek kelompok mata kuliah **Aplikasi Berorientasi Service (TIK3181)**.

Repository: **https://github.com/IDika31/kantinkampus-tik3181**.

Anggota kelompok:

- ANDIKA PRATAMA PUTRA NUGRAHA ? 240211060019: koordinasi, arsitektur, backend dan integrasi.
- EZRA MIGHTY LUMENTUT ? 240211060032: keamanan dan QA.
- FADHLAN ADREVY SYAWAL ? 240211060034: DevOps, observabilitas, dokumentasi dan evaluasi.

Nomor kelompok belum ditentukan. Jangan mengarang nomor kelompok, identitas, hasil uji atau kontribusi anggota.

### 1. Baca dan pahami aturan tugas

Baca PDF `Tugas Akhir Kelompok ? Aplikasi Berorientasi Service (TIK3181).pdf` bila tersedia, lalu baca README.md, docs/persyaratan.md, CONTRIBUTING.md, docs/quickstart.md, docs/errors.md, docs/adr/0002-strategi-autentikasi.md dan docs/penggunaan-ai.md. PDF asli berada di workspace pemilik proyek dan mungkin tidak ikut di-clone; docs/persyaratan.md memetakan ketentuannya. Bila menemukan konflik yang tidak bisa diselesaikan, minta PDF asli sambil melanjutkan pekerjaan independen yang jelas.

Ketentuan PDF yang menjadi tanggung jawab saya:

- Login menghasilkan token JWT atau sejenisnya.
- Semua endpoint yang mengubah data harus bertoken; login merupakan endpoint publik untuk memperoleh token.
- Minimal dua role: user dan admin, dengan otorisasi yang benar.
- Secret/password/kunci tidak ditulis dalam kode dan `.env.example` tersedia.
- Semua error HTTP menggunakan Problem Details **RFC 9457**.
- CI menjalankan lint dan minimal tiga test otomatis pada setiap push.
- Dokumentasi meliputi katalog error, kontrak API, catatan keputusan, evaluasi dan penggunaan AI penting.
- Quickstart harus dicoba oleh anggota pada laptop berbeda, dan kontribusi individu diperiksa melalui commit, PR, review, serta pemahaman kode.

Jangan mengganti arsitektur atau teknologi utama: **Node.js 24, Express.js, SQLite per service, RabbitMQ, OpenTelemetry/Jaeger**. Tema KantinKampus: order-service menerima pesanan, memanggil menu-service lewat REST, dan menerbitkan order.created yang dikonsumsi notification-service.

### 2. Siapkan branch dan identitas yang benar

Periksa kondisi working tree sebelum mengubah apa pun. Jangan membuang perubahan milik orang lain.

```sh
git status
git var GIT_AUTHOR_IDENT
gh api user --jq .login
git switch -c review/security
```

Jika repository belum ada, clone terlebih dahulu. Bila tidak punya izin push, gunakan fork milik akun saya dan PR ke repository utama. Pastikan author dan akun GitHub milik saya sendiri. Jika identitas Git masih milik Andika atau orang lain, minta username/email Git saya yang benar sebelum commit/push; gunakan pengaturan lokal repository. Jangan menebak email atau memakai identitas teman. Jangan mengubah author, tanggal, atau riwayat commit lama.

### 3. Audit kode yang sudah ada sebelum menentukan perubahan

Baca shared/security.mjs, shared/http.mjs, shared/config.mjs, shared/telemetry.mjs, aplikasi ketiga service dan test-nya. Jalankan baseline:

```sh
npm ci
npm run lint
npm test
node tools/validate-contracts.mjs
```

Identifikasi celah atau test yang belum ada. Jangan membuat commit kosong, rename tanpa alasan, atau memecah perubahan kosmetik agar terlihat banyak kontribusi. Implementasi awal sudah ada; tujuan saya adalah review, koreksi dan peningkatan yang dapat dibuktikan.

### 4. Kerjakan peningkatan keamanan yang nyata

Uji dan perbaiki temuan yang memang ada. Prioritaskan:

1. Verifikasi JWT untuk signature salah, algoritma tidak diizinkan, kedaluwarsa, issuer/audience salah, serta sub/role hilang atau tidak valid. Jangan hanya memeriksa apakah token berbentuk string.
2. Pastikan user tidak dapat mengubah menu, memakai endpoint admin, membaca/mengubah pesanan milik akun lain, atau membaca notifikasi pengguna lain. User hanya boleh membatalkan order created miliknya sesuai kontrak saat ini.
3. Verifikasi endpoint internal menu menolak service token hilang/salah. Service token tidak boleh muncul dalam respons publik, log, screenshot, kontrak, atau bukti uji.
4. Uji input tidak valid, field tambahan, tipe data salah, body terlalu besar, JSON rusak, pagination/filter, idempotency conflict dan transisi status yang tidak sah. Perbaiki bila perilaku bertentangan dengan kontrak.
5. Uji rate limit login dan periksa bahwa respons login gagal tidak membocorkan apakah username ada. Pastikan token/password tidak dicetak pada log atau disimpan dalam laporan uji.
6. Pertahankan password hashing bersalt, secret eksternal, WWW-Authenticate pada penolakan token, Cache-Control no-store untuk login, dan pemeriksaan role/ownership.
7. Semua respons error harus application/problem+json dan memiliki type, title, status, detail, instance, code, correlation_id. Error 500 tidak boleh membocorkan stack trace atau secret. Correlation ID harus tersedia untuk diagnosis.

Buat test yang menangkap perilaku atau bug nyata; minimal perluas kasus JWT/otorisasi yang belum diuji. Test harus gagal sebelum perbaikan jika ada bug, lalu lulus setelahnya. Bila audit tidak menemukan bug pada satu area, tulis hasil review dan tambah coverage untuk risiko yang belum diuji, bukan mengarang celah.

### 5. Batas file dan koordinasi

Fokus saya:

- shared/security.mjs dan shared/http.mjs bila ada koreksi keamanan.
- Test keamanan pada services/*/test/.
- Middleware/otorisasi handler bila ditemukan celah.
- docs/errors.md, docs/adr/0002-strategi-autentikasi.md.
- Laporan baru docs/bukti/qa-keamanan-ezra.md.
- Bagian Security pada docs/evaluasi.md, berdasarkan hasil aktual.
- Catatan bantuan penting di docs/penggunaan-ai.md jika memakai AI.

Jangan mengubah Compose, Dockerfile, pipeline, slide atau generator video yang sedang ditangani Fadhlan tanpa koordinasi. Bila perilaku API berubah, sinkronkan tools/export-openapi.mjs lalu jalankan npm run contracts agar kontrak YAML tidak tertimpa perubahan lama saat CI. Hindari perubahan format massal.

### 6. Verifikasi dan dokumentasikan bukti

Setelah perubahan:

```sh
npm run lint
npm test
npm run contracts
node tools/validate-contracts.mjs
git diff --check
```

Jika Docker tersedia, jalankan Compose dan uji penolakan tanpa token serta role salah dari HTTP sebenarnya. Jangan mengklaim integrasi Compose telah berhasil bila Docker belum tersedia. Bila saya memakai laptop berbeda dari penulis awal, ikuti quickstart dan catat hasilnya sebagai validasi anggota independen.

Laporan QA harus berisi tanggal, environment/versi alat, commit yang diuji, skenario, expected/actual, jumlah test lulus/gagal yang sebenarnya, temuan/perbaikan, dan batasan. Semua contoh credential/token disamarkan. Cantumkan path test sebagai bukti. Jangan mengubah tabel ISO/IEC 25010 menjadi klaim sertifikasi atau nilai sempurna.

### 7. Buat commit dan PR yang bisa ditinjau

Gunakan identitas Git saya dan waktu asli. Stage hanya file relevan. Pisahkan perubahan berdasarkan masalah yang selesai, misalnya:

- test: extend JWT and ownership security coverage
- fix: enforce <temuan keamanan yang benar-benar diperbaiki>
- docs: record security verification and error behavior

Itu contoh, bukan jumlah commit wajib. Jangan membuat commit fix bila tidak ada perbaikan. Tidak perlu menambahkan bot/AI sebagai author atau co-author; penggunaan AI penting tetap dicatat sesuai PDF. Jangan force-push ke main atau membuat approval review palsu.

Push branch, buka PR ke main, dan tulis deskripsi yang memuat masalah, perubahan, cara uji, hasil aktual serta keterbatasan. Jika akun saya tidak punya akses, berikan URL PR dari fork. Minta review anggota lain dan tanggapi masukan dengan perubahan sebenarnya.

### 8. Hasil akhir yang saya perlukan

Berikan daftar perubahan beserta path file, ringkasan hasil test, hash commit, URL branch/PR, dan kendala yang masih ada. Sertakan penjelasan singkat yang bisa saya pelajari untuk menjawab dosen:

- Bagaimana login menghasilkan token dan bagaimana ketiga service memverifikasinya?
- Apa beda autentikasi, role, dan ownership?
- Mengapa memakai hashing bersalt dan secret di luar kode?
- Mengapa respons tertentu 401, 403, 409, atau 422?
- Bagaimana correlation ID membantu investigasi tanpa membocorkan token?

Teruskan pekerjaan hingga perubahan yang disepakati selesai diuji dan siap direview. Jangan mengklaim saya telah memahami kode sebelum saya mempelajari dan memverifikasinya sendiri.
