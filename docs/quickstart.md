# Quickstart KantinKampus

## Prasyarat

Git, Docker Engine Linux, Docker Compose v2+, koneksi internet untuk unduhan pertama, serta port 3001/3002/3003/5672/15672/16686/4318 yang tersedia. Node.js 24.12+ diperlukan untuk test host; SQLite menggunakan modul bawaan `node:sqlite`.

Di Windows, aktifkan Virtual Machine Platform dan WSL 2, restart jika diminta, lalu jalankan aplikasi Docker Desktop sebelum menjalankan Compose dan pastikan `docker version` menampilkan bagian Client maupun Server. Pesan virtualization support not detected harus diselesaikan sebelum Compose dapat berjalan. Jangan memakai `wsl --unregister docker-desktop` sebagai langkah rutin karena dapat menghapus data Docker.

## Menyalakan dari clone baru

```sh
git clone https://github.com/IDika31/kantinkampus-tik3181.git
cd kantinkampus-tik3181
docker compose up --build -d --wait
docker compose ps
docker compose exec order-service node tools/credentials.mjs
```

Init membuat secret/password acak secara otomatis; tiga database dan broker memakai named volumes terpisah. Akun user adalah `mahasiswa`, akun admin `admin`. Baca password dari perintah terakhir, gunakan hanya pada lingkungan demo pribadi, dan jangan masukkan output credential ke screenshot/commit.

## Alur demo di PowerShell

```powershell
# Credential hanya disimpan ke variabel, tidak ditulis ke repository.
$demoSecret = docker compose exec -T order-service node -e "process.stdout.write(require('node:fs').readFileSync('/run/kantin/secrets.json','utf8'))" | ConvertFrom-Json
$loginBody = @{ username='mahasiswa'; password=$demoSecret.USER_PASSWORD } | ConvertTo-Json
$loginResult = Invoke-RestMethod -Method Post -Uri 'http://localhost:3002/api/v1/auth/login' -ContentType 'application/json' -Body $loginBody
$demoHeaders = @{ Authorization="Bearer $($loginResult.access_token)"; 'X-Correlation-ID'='demo-kantin-001'; 'Idempotency-Key'='demo-order-001' }
$orderBody = @{ menu_id='nasi-ayam'; quantity=2 } | ConvertTo-Json
$demoOrder = Invoke-RestMethod -Method Post -Uri 'http://localhost:3002/api/v1/orders' -Headers $demoHeaders -ContentType 'application/json' -Body $orderBody
$demoOrder
Invoke-RestMethod -Uri 'http://localhost:3003/api/v1/notifications' -Headers $demoHeaders
```

Tunggu sebentar bila event belum selesai diproses. Ulangi dengan Idempotency-Key yang sama untuk mendapatkan order yang sama. Gunakan key baru untuk membuat order baru. Di Swagger, masukkan hanya nilai JWT pada Authorize, tanpa mengetik `Bearer` dua kali.

## Menguji

```sh
npm ci
npm run lint
npm test
npm run contracts
node tools/validate-contracts.mjs
npm run test:integration
```

Test unit/integrasi HTTP lokal memakai SQLite in-memory dan tidak membutuhkan Docker. `test:integration` membutuhkan seluruh Compose aktif; skrip ini sengaja menghentikan dan menyalakan menu-service serta broker, lalu memverifikasi pemulihan. Bukti aktual disimpan di `docs/bukti/` tanpa token/password. Pipeline GitHub Actions menjalankan lint/test dan integrasi Compose setiap push/PR.

## Melihat trace dan log

Buka http://localhost:16686, pilih `order-service`, lalu cari trace yang mencakup `POST /api/v1/orders`, client span `GET menu-service menu`, server span `GET /internal/menus/nasi-ayam`, publish, dan consume. Trace dapat memakai filter tag `correlation.id=demo-kantin-001`. Log:

```sh
docker compose logs --no-color order-service menu-service notification-service
```

Header `X-Correlation-ID` diteruskan pada REST dan envelope event. `traceparent` W3C diteruskan pada REST dan RabbitMQ. Jaeger menyimpan trace dalam memori; bukti ekspor JSON dan screenshot perlu disimpan sebelum Jaeger dihapus/restart.

## Gangguan, konfigurasi, dan penghentian

- Stop menu: `docker compose stop menu-service`. Create pada menu yang sebelumnya divalidasi memakai cache hingga 5 menit. Setelah dua kegagalan, breaker terbuka. Menu yang belum ada di cache menghasilkan 503.
- Pulihkan: `docker compose start menu-service`, tunggu setidaknya 5 detik, lalu create lagi untuk melihat `validation_source: live`.
- Stop broker: `docker compose stop rabbitmq`. Create tetap tersimpan; event menunggu di outbox. `docker compose start rabbitmq` memicu reconnect dan pengiriman ulang.
- Stop biasa: `docker compose down`. Data tetap ada.
- `.env` opsional bisa dibuat dari `.env.example` untuk mengatur nilai sebelum bootstrap pertama. Secret acak yang sudah dibuat dipertahankan. Rotasi akun memerlukan prosedur migrasi; mengganti `.env` saja tidak mengubah password pengguna lama.
- Menghapus volume (`down -v`) menghapus semua database, broker, dan credential. Lakukan hanya jika sengaja ingin reset data demo.

Uji quickstart pada laptop anggota lain harus dicatat oleh penguji di laporan QA dengan tanggal, versi alat, langkah, hasil, dan hambatan sebenarnya. Lihat contoh laporan uji aktual di [laporan quickstart Fadhlan](bukti/quickstart-fadhlan.md).
