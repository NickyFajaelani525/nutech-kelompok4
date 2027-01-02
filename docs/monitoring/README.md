# Monitoring NuTech Digital

Baru mempelajari monitoring? Ikuti [latihan dari klik katalog sampai notifikasi Telegram](alur-kerja.md) pada instalasi yang sudah berjalan.

Jalankan perintah dari root repository di Linux dengan Docker Engine, Docker Compose v2.17+ dengan BuildKit, Python 3 dan curl. Gunakan hanya pada host tepercaya. Node Exporter membaca filesystem host dan cAdvisor memiliki akses ke API Docker dan containerd. Filter Prometheus membatasi seri yang disimpan, bukan akses cAdvisor ke host.

## Alur data

```mermaid
flowchart LR
  B[Express /metrics] --> P[Prometheus]
  N[Node Exporter] --> P
  C[cAdvisor] --> P
  F[Nginx stub_status] --> E[Nginx Exporter] --> P
  P -->|PromQL| G[Grafana]
  P -->|Alert| A[Alertmanager]
  A -. opsional .-> T[Telegram]
```

Prometheus mengambil metrik dan mengevaluasi aturan tiap 15 detik. Prometheus juga memantau dirinya sendiri dan Alertmanager. [Compose monitoring](../../docker-compose.monitoring.yml) memakai network `nutech-monitoring` dan volume persisten untuk Prometheus, Grafana dan Alertmanager.

## 1. Periksa aplikasi dan jaringan

Jalankan [Compose aplikasi](../../docker-compose.app.yml) lebih dulu dengan image backend dan frontend milik tim serta secret database. Jika aplikasi sudah berjalan, cukup periksa:

```bash
docker ps --filter name=nutech --format 'table {{.Names}}\t{{.Status}}\t{{.Networks}}'
docker network inspect nutech-kelompok4_app --format '{{range .Containers}}{{println .Name}}{{end}}'
```

Network eksternal harus memuat service `backend` pada port internal 3000. Jika nama berbeda, set `NUTECH_APP_NETWORK` ke nama network aplikasi di terminal yang sama. Untuk nama project Ansible di develop, pilih satu environment per stack. Gunakan `export NUTECH_APP_NETWORK=nutech-staging_app` untuk project `nutech-staging` atau `export NUTECH_APP_NETWORK=nutech_app` untuk project `nutech`. Pastikan nama aktual dengan `docker network ls`. Jangan gunakan network database. Target backend pada [prometheus.yml](../../monitoring/prometheus.yml) memakai DNS Docker, sehingga port frontend di laptop tidak memengaruhi scrape.

## 2. Siapkan secret Grafana

Sebelum startup pertama, jalankan sekali. Folder Telegram dibuat agar Compose tidak membuatnya dengan pemilik root. Password tidak ditampilkan dan file lama tidak ditimpa.

```bash
python3 - <<'PY'
import os
from pathlib import Path
from getpass import getpass

root = Path("secrets")
root.mkdir(mode=0o700, exist_ok=True)
if root.stat().st_mode & 0o077:
    raise SystemExit("Gunakan folder secrets privat milik pengguna (mode 0700).")
(root / "telegram").mkdir(mode=0o755, exist_ok=True)
path = root / "grafana_admin_password.txt"
if not path.exists():
    value = getpass("Password admin Grafana (minimal 12 karakter): ")
    if len(value) < 12 or value != getpass("Ulangi password: "):
        raise SystemExit("Password terlalu pendek atau tidak cocok.")
    with path.open("x") as f:
        f.write(value)
        f.flush()
        os.fchmod(f.fileno(), 0o444)
PY
git check-ignore secrets/grafana_admin_password.txt
```

File dibaca oleh pengguna non-root di container. Folder induk privat membatasi akses pengguna lain di host. Secret Compose lokal berupa file plaintext yang diabaikan Git. Setelah akun dibuat, ubah password melalui Grafana, bukan dengan mengganti file inisialisasi.

## 3. Jalankan dan cek

Perintah ini untuk instalasi baru. Pada instalasi lama, periksa perubahan Compose lebih dulu karena `up` bisa membuat ulang container. Jika sebelumnya menggunakan IPAM lokal, sertakan `-f docker-compose.monitoring.override.local.yml` setelah file utama pada setiap perintah Compose.

```bash
docker compose -f docker-compose.monitoring.yml config --quiet
docker compose -f docker-compose.monitoring.yml up -d --build --wait --wait-timeout 180
docker compose -f docker-compose.monitoring.yml ps
docker exec nutech-prometheus promtool check config /etc/prometheus/prometheus.yml
docker exec nutech-alertmanager amtool check-config /etc/alertmanager/alertmanager.yml
```

| Layanan | Akses lokal | Variabel port host |
| --- | --- | --- |
| Prometheus | [Targets](http://127.0.0.1:9090/targets) | `NUTECH_PROMETHEUS_PORT` |
| Grafana | [Dashboard NuTech](http://127.0.0.1:3001/d/nutech-overview) | `NUTECH_GRAFANA_PORT` |
| Alertmanager | [Alert aktif](http://127.0.0.1:9093) | `NUTECH_ALERTMANAGER_PORT` |
| Node Exporter | [Metrik host](http://127.0.0.1:9100/metrics) | `NUTECH_NODE_EXPORTER_PORT` |
| Nginx Exporter | [Metrik Nginx](http://127.0.0.1:9113/metrics) | `NUTECH_NGINX_EXPORTER_PORT` |
| cAdvisor | [Metrik container](http://127.0.0.1:8085/metrics) | `NUTECH_CADVISOR_PORT` |

Jika bentrok, pilih port kosong untuk NuTech sebelum startup, misalnya `export NUTECH_GRAFANA_PORT=13001`. Sesuaikan URL browser saja. Port internal antarlayanan tetap.

## 4. Verifikasi dashboard dan alert

Login ke Grafana dengan pengguna `admin`. Pilih **Dashboards → NuTech → NuTech Digital • Monitoring**. [Dashboard](../../grafana/dashboards/nutech-dashboard.json) dimuat otomatis dan diperbarui setiap 15 detik. Ubah JSON di repository untuk menyimpan perubahan. Delapan panel mencakup koneksi aktif Nginx, uptime backend, request per detik, persentase 4xx/5xx, CPU dan RAM per container, disk I/O host, serta latensi p50/p95/p99.

Buka katalog beberapa kali lalu tunggu dua interval scrape. Grafik HTTP mengecualikan healthcheck. Tanpa request, latensi dapat kosong. Di **Explore → Prometheus**, uji:

```promql
up
```

Harapkan nilai 1 untuk prometheus, backend, node-exporter, cadvisor, nginx dan alertmanager. Periksa juga `/health` lewat frontend agar koneksi database teruji. Target UP hanya membuktikan scrape berhasil.

```promql
count by (name) (container_memory_working_set_bytes{job="cadvisor",name=~"nutech-.*"})
```

Hanya container NuTech muncul di panel per container. CPU 100% setara satu core. Disk I/O dan alert resource host juga mencakup beban aplikasi lain.

Lihat [aturan](../../monitoring/alert.rules.yml) di [Prometheus Alerts](http://127.0.0.1:9090/alerts).

| Alert | Kondisi |
| --- | --- |
| ServiceDown | Scrape gagal atau nginx_up bernilai 0 selama 1 menit |
| HighCPUUsage | CPU host >80% selama 5 menit |
| HighMemoryUsage | RAM host >85% |
| LowDiskSpace | Ruang tersedia pada / <15% |
| HighHTTPErrorRate | Rasio 5xx backend >5% selama 2 menit, tanpa healthcheck |

Default [Alertmanager lokal](../../monitoring/alertmanager.yml) tidak mengirim pesan keluar. Ikuti [panduan Telegram](telegram.md) setelah bot dan chat tujuan disepakati. ID dummy tidak dapat membuktikan pengiriman nyata.

### Skenario demo ServiceDown

Hanya setelah disetujui, gunakan Node Exporter NuTech yang sedang sehat. Pengambilan metrik host terhenti sementara. Jangan hentikan Prometheus atau Alertmanager karena keduanya diperlukan untuk mengamati alert.

1. Rekam kondisi awal `up{job="node-exporter"} == 1`.
2. Jalankan `docker stop nutech-node-exporter` dan pantau perubahan dari Pending ke Firing. Tunggu setidaknya satu menit setelah scrape pertama gagal, ditambah waktu pengelompokan 15 detik.
3. Jalankan `docker start nutech-node-exporter` segera setelah bukti terkumpul, termasuk jika pengujian gagal.
4. Pastikan target UP kembali dan alert hilang dari daftar aktif. Simpan screenshot Targets, dashboard, Firing dan notifikasi FIRING/RESOLVED jika Telegram aktif. Sembunyikan kredensial.

## Pemecahan masalah

- **Network eksternal tidak ditemukan** — cek nama project Compose aplikasi dan `NUTECH_APP_NETWORK`. Network kosong tidak menyediakan DNS backend.
- **Pool subnet penuh** — cek subnet Docker dan rute host/VPN. Gunakan override IPAM lokal dengan subnet bebas. Jangan hapus network project lain.
- **Backend DOWN** — lihat Last Error di Targets dan pastikan Prometheus serta backend terhubung ke network aplikasi yang sama.
- **Panel container kosong** — cek `container_memory_working_set_bytes` di cAdvisor, awalan nama `nutech-` dan akses socket containerd di host.
- **Aturan belum diperbarui** — cek file di container dengan promtool. Jika file terbaru sudah terpasang dan valid, gunakan `docker kill --signal=SIGHUP nutech-prometheus` untuk reload.

## Verifikasi Nginx

Bangun ulang image frontend dari [Dockerfile](../../frontend/Dockerfile) dan terapkan melalui Compose aplikasi sebelum memulai exporter. Image lama yang hanya mendengarkan port 8080 belum menyediakan status internal. Endpoint `frontend:8080/metrics` tetap meneruskan metrik Express.

[Konfigurasi Nginx](../../frontend/nginx.conf) membuka `frontend:8082/stub_status` di jaringan aplikasi tanpa publikasi port 8082 ke host. Compose membangun image exporter dari binary resmi dan BusyBox untuk healthcheck. Prometheus mengambil metrik dari `nginx-exporter:9113`.

```bash
curl -fsS http://127.0.0.1:9113/metrics | grep -E '^nginx_(up|connections_active) '
```

Harapkan `nginx_up 1`. Jika `up{job="nginx"}` bernilai 1 tetapi `nginx_up` bernilai 0, periksa image frontend, jaringan aplikasi, dan respons endpoint status. Panel koneksi aktif juga menghitung koneksi idle serta permintaan exporter saat scrape.
