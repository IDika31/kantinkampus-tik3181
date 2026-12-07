# Kontribusi kelompok

Gunakan akun GitHub dan identitas Git pribadi. Pembagian pekerjaan di README merupakan tanggung jawab yang harus dilaksanakan; authorship hanya untuk perubahan yang benar-benar dikerjakan atau ditinjau dan diubah oleh pemilik identitas.

1. Clone repo atau fork bila belum memiliki izin push. Pemilik repo menambahkan collaborator setelah memperoleh username GitHub anggota yang benar.
2. Periksa `git var GIT_AUTHOR_IDENT` dan `gh api user --jq .login`; pastikan sesuai pemilik sesi. Gunakan konfigurasi lokal repository bila komputer dipakai bersama.
3. Buat branch kerja `review/security` (Ezra) atau `review/deployment-docs` (Fadhlan). Prompt kerja pribadi dibagikan terpisah di luar repository.
4. Lakukan review/perubahan nyata, jalankan test yang relevan, catat temuan dan keterbatasan secara akurat.
5. Periksa `git diff`, stage file yang memang dikerjakan, lalu commit dengan ringkasan perubahan. Hindari commit kosong atau perubahan kosmetik untuk menambah jumlah commit.
6. Push branch dan buka PR. Cantumkan masalah, perubahan, bukti pengujian, serta batasan. Anggota lain melakukan review sebelum merge.

Jangan rewrite author/tanggal commit lama, memakai email anggota lain, mengarang persetujuan review, atau mengklaim hasil pengujian yang belum dijalankan. Gunakan `Co-authored-by` hanya untuk kolaborasi nyata dengan persetujuan pemilik identitas. Tidak ada attribution bot/AI pada commit; penggunaan AI penting dicatat ringkas di docs/penggunaan-ai.md sesuai PDF.

PDF menilai kontribusi dari commit/PR/review dan pemahaman saat tanya jawab. Banyaknya commit sendiri tidak menjamin nilai. Simpan laporan quickstart dari laptop anggota yang tidak menulisnya, dan catatan stand-up yang benar-benar terjadi.
