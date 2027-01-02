# Dari klik katalog sampai grafik Grafana dan pesan Telegram

Ikuti satu contoh sampai selesai. Saat pengunjung membuka katalog, bagaimana kita tahu berapa kali backend melayani permintaan, seberapa cepat responsnya, dan kapan tim perlu diberi tahu?

Latihan ini memakai instalasi lokal yang sudah berjalan. Semua perintah dijalankan dari folder yang berisi `docker-compose.monitoring.yml`. Latihan hanya membaca data dan mengakses katalog. Tidak perlu menghentikan container, mengirim pesan Telegram, atau mengubah konfigurasi.

## 1. Kenali dua jalur yang berjalan bersamaan

```mermaid
flowchart TD
  U[Browser] -->|GET /api/products| N[Nginx frontend]
  N --> B[Express]
  B --> DB[(PostgreSQL)]
  P[Prometheus] -->|baca /metrics| B
  P -->|baca /metrics| E[Nginx Exporter]
  E -->|baca /stub_status| N
  P -->|metrik laptop| H[Node Exporter]
  P -->|metrik container| C[cAdvisor]
  G[Grafana] -->|minta data dengan PromQL| P
  P -->|alert firing| A[Alertmanager]
  A -->|jika Telegram aktif| T[Telegram]
```

**Jalur aplikasi.** Nginx menyajikan halaman React. Saat React meminta daftar produk, Nginx meneruskan URL yang diawali `/api/` ke Express. Backend membaca PostgreSQL lalu mengembalikan respons melalui Nginx.

**Jalur monitoring.** Express mencatat jumlah dan durasi permintaan. Prometheus secara berkala mengambil angka tersebut, proses yang disebut *scrape*. Grafana membaca riwayat angka dari Prometheus. Pada saat yang sama, Prometheus mengevaluasi aturan alert. Menutup tab Grafana tidak menghentikan pengiriman alert.

## 2. Pastikan layanan yang diperlukan sudah berjalan

```bash
docker ps -a --filter name=nutech --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
```

Cari tiga layanan aplikasi (frontend, backend, database) dan enam layanan monitoring (Prometheus, Grafana, Alertmanager, Node Exporter, cAdvisor, Nginx Exporter). Perhatikan status `healthy` dan port yang diterbitkan frontend.

- Jika semua sudah berjalan, lanjut ke langkah 3. Jika instalasi belum ada, ikuti [panduan pemasangan](README.md) mulai dari aplikasi, jaringan, secret, lalu monitoring.
- Contoh memakai port frontend **8086** dari laptop pengujian. Bila terlihat `127.0.0.1:PORT->8080/tcp`, gunakan angka di posisi `PORT`. Port host dapat berbeda di laptop lain.
- [Compose aplikasi](../../docker-compose.app.yml) menjalankan aplikasi. [Compose monitoring](../../docker-compose.monitoring.yml) menjalankan alat pemantau. Jaringan aplikasi memungkinkan Prometheus menemukan `backend` dan Nginx Exporter menemukan `frontend`. Jaringan `nutech-monitoring` menghubungkan alat pemantau. Volume menyimpan data saat container dibuat ulang.

## 3. Bedakan aplikasi sehat dan metrik terbaca

Di terminal yang sama, jalankan kedua perintah ini.

```bash
APP=http://127.0.0.1:8086
curl -i "$APP/health"
```

Harapkan HTTP 200, `"status":"ok"` dan `"database":"connected"`. [Endpoint health](../../backend/src/routes/health.js) menjalankan `SELECT 1` ke PostgreSQL. Jika koneksi gagal, backend mengembalikan HTTP 503.

```bash
curl -fsS "$APP/metrics" | grep '^http_requests_total' | head
```

Di sini yang dicari adalah angka. [Kode metrik Express](../../backend/src/metrics.js) menambah penghitung saat permintaan selesai dan mencatat durasinya. Membaca `/metrics` sendiri dikecualikan agar proses pemantauan tidak menambah hitungan trafik.

**Cara membaca satu baris** — misalnya `http_requests_total{method="GET",route="/api/products/",status="200"} 12` berarti proses backend telah melayani 12 permintaan GET yang cocok dengan label tersebut sejak penghitung dimulai. Ini jumlah kumulatif. Kecepatan per detik dihitung di langkah 5.

## 4. Buat perubahan yang bisa dilihat

Cek hitungan awal, kirim delapan permintaan baca, lalu bandingkan hitungan akhir.

```bash
curl -fsS "$APP/metrics" | grep '^http_requests_total{' | grep '/api/products'
for i in 1 2 3 4 5 6 7 8; do
  curl -sS -o /dev/null -w 'HTTP %{http_code}\n' "$APP/api/products"
  sleep 1
done
curl -fsS "$APP/metrics" | grep '^http_requests_total{' | grep '/api/products'
```

Jika katalog belum pernah diakses, hasil awal bisa kosong. Harapkan delapan baris HTTP 200. Jika tidak ada pengunjung lain, hitungan GET produk berstatus 200 naik delapan. Contohnya dari 12 menjadi 20. Tidak ada produk yang dibuat atau dihapus.

## 5. Ikuti angka itu ke Prometheus

Tunggu sekitar 30 detik. [Konfigurasi Prometheus](../../monitoring/prometheus.yml) mengatur pengambilan data setiap 15 detik dengan batas waktu 10 detik. Buka [Targets](http://127.0.0.1:9090/targets). Keenam target berikut seharusnya **UP**.

| Job | Apa yang dibaca Prometheus |
| --- | --- |
| backend | Jumlah dan durasi permintaan Express di `backend:3000/metrics` |
| nginx | Statistik koneksi dari Nginx Exporter yang membaca `frontend:8082/stub_status` |
| node-exporter | CPU, memori, disk dan filesystem seluruh host |
| cadvisor | Pemakaian sumber daya container yang namanya diawali `nutech-` setelah filter |
| prometheus | Kondisi Prometheus sendiri |
| alertmanager | Kondisi layanan pengelola notifikasi |

Mengapa ada enam target padahal Grafana juga berjalan? Grafana berperan sebagai pembaca data. Di konfigurasi ini Prometheus memantau dirinya sendiri dan lima sumber lain.

Buka [Query](http://127.0.0.1:9090/query), masukkan satu ekspresi per percobaan, lalu klik **Execute**. Bahasa kueri ini disebut **PromQL**.

| Coba kueri | Cara membaca |
| --- | --- |
| `up` | 1 berarti scrape terakhir berhasil, 0 berarti gagal. Periksa **Last Error** di Targets jika gagal. |
| `http_requests_total{job="backend",route=~"/api/products/?"}` | Cocokkan nilai dan label dengan langkah 4. Pilih tampilan grafik untuk melihat kenaikan. |
| `sum(rate(http_requests_total{job="backend",route=~"/api/products/?"}[2m]))` | Perkiraan rata-rata permintaan produk per detik selama dua menit terakhir. Setelah trafik berhenti, nilainya kembali ke nol. |
| `nginx_up{job="nginx"}` | 1 berarti exporter berhasil membaca Nginx. Jika 0 meski target exporter UP, periksa [status internal Nginx](../../frontend/nginx.conf). |

Dari laptop, `/metrics` pada port frontend diteruskan ke Express. Di Docker, Prometheus mengambil angka yang sama langsung dari backend satu kali. Statistik koneksi Nginx berasal dari endpoint internal yang berbeda. Port 8082 tidak perlu dibuka ke laptop.

## 6. Baca delapan panel Grafana

Masuk ke [Dashboard NuTech](http://127.0.0.1:3001/d/nutech-overview/nutech-digital-e280a2-monitoring) dengan akun lokal. Pilih **Last 5 minutes** lalu **Refresh**. Jika latihan tadi sudah lewat lima menit, perlebar rentang waktu atau ulangi langkah 4.

| Panel | Pertanyaan yang dijawab |
| --- | --- |
| Uptime backend | Sudah berapa lama proses Express ini berjalan sejak terakhir dimulai? |
| Request per detik | Seberapa ramai seluruh API selama interval grafik? Healthcheck otomatis dikecualikan. |
| Persentase error HTTP | Berapa persen permintaan menghasilkan 4xx seperti 404 atau 5xx seperti 500? |
| Koneksi aktif Nginx | Berapa koneksi yang sedang terbuka, termasuk koneksi idle dan pemeriksaan exporter? Satu koneksi tidak selalu berarti satu pengunjung. |
| CPU per container | Container NuTech mana yang memakai CPU paling banyak? 100% setara satu core. |
| Memori per container | Berapa banyak RAM aktif yang digunakan tiap container NuTech? |
| Disk I/O host | Seberapa cepat seluruh laptop membaca dan menulis data? Aktivitas proyek lain juga tercakup. |
| Latensi HTTP backend | Berapa lama waktu respons pada p50, p95 dan p99? Jika p95 sekitar 200 ms, sekitar 95% permintaan selesai dalam 200 ms atau kurang. |

Jika grafik latensi kosong, cek apakah ada permintaan selain `/health` pada rentang yang dipilih. Persentil dari sedikit sampel hanya cocok untuk demonstrasi. Kueri panel disimpan di [dashboard JSON](../../grafana/dashboards/nutech-dashboard.json). [Data source](../../grafana/provisioning/datasources/prometheus.yml) memberi tahu Grafana alamat Prometheus.

## 7. Telusuri satu gangguan sampai pulih

Buka [Prometheus Alerts](http://127.0.0.1:9090/alerts) untuk melihat hasil evaluasi aturan dan [Alertmanager](http://127.0.0.1:9093) untuk melihat alert aktif. Gunakan simulasi Node Exporter yang sudah dilakukan pada 2 Januari 2027 sebagai contoh. Tidak perlu menghentikan layanan lagi.

| Waktu WIB | Apa yang terjadi |
| --- | --- |
| 12.44.01 | Node Exporter dihentikan saat demo. Aplikasi tetap melayani permintaan. |
| 12.44.19 | **Pending**. Prometheus mendeteksi scrape gagal dan mulai menghitung durasi. |
| 12.45.17 | **Firing**. Kondisi bertahan sekitar satu menit. Prometheus mengirim alert ke Alertmanager. |
| 12.45.35 | Penghitung pengiriman Telegram bertambah. Node Exporter dinyalakan kembali. |
| 12.45.47 | **Inactive**. Kondisi gagal sudah hilang setelah scrape berhasil. |
| 12.46.32 | Penghitung Telegram sudah bertambah lagi untuk pemulihan **RESOLVED**. |

Prometheus mengevaluasi [lima aturan](../../monitoring/alert.rules.yml) setiap 15 detik. Durasi dihitung sejak kondisi pertama kali terdeteksi. Jika pulih saat Pending, alert tidak mencapai Firing.

| Aturan | Pemicu |
| --- | --- |
| ServiceDown | Scrape gagal atau Nginx gagal dibaca selama 1 menit |
| HighCPUUsage | CPU seluruh host di atas 80% selama 5 menit |
| HighMemoryUsage | RAM host di atas 85% |
| LowDiskSpace | Ruang tersisa di filesystem root di bawah 15% |
| HighHTTPErrorRate | Lebih dari 5% respons backend berstatus 5xx selama 2 menit, tanpa healthcheck |

Dua aturan RAM dan disk berlaku saat evaluasi menemukan pelanggaran, tanpa durasi tunggu tambahan. Disk I/O yang tinggi tidak otomatis berarti disk hampir penuh.

[Konfigurasi Telegram](../../monitoring/alertmanager.telegram.yml) menunggu 15 detik untuk kelompok alert baru dan mengirim kabar pemulihan. Pengiriman bisa menyusul perubahan status di Prometheus. Instalasi baru memakai penerima lokal sampai [Telegram diaktifkan](telegram.md). Jangan tampilkan token atau password saat demo.

## 8. Cek pemahaman sebelum presentasi

- **Backend UP tetapi katalog gagal dibuka. Apa yang dicek?** Lihat respons `/health`, kemudian `/api/products`. Scrape berhasil hanya membuktikan endpoint metrik bisa dibaca.
- **Grafana kosong. Mulai dari mana?** Periksa rentang waktu, lalu jalankan kueri yang sama di Prometheus. Jika di sana ada data, periksa data source dan filter panel. Jika kosong, periksa Targets dan metrik mentah.
- **CPU laptop tinggi padahal container NuTech ringan. Kenapa?** Alert CPU membaca seluruh host melalui Node Exporter. Grafik per container hanya menampilkan NuTech melalui cAdvisor.
- **Jika Prometheus sendiri mati, apakah aturan ServiceDown ini tetap berjalan?** Tidak. Mesin evaluasinya ikut berhenti. Pemantauan kegagalan Prometheus sendiri memerlukan pemeriksa independen.
