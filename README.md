# NuTech Digital (Kelompok 4G / 4Cihuy)

Aplikasi web e-commerce sederhana yang menjadi objek proyek **DevSecOps** Kelompok 4G (4Cihuy). Repository ini memuat source code aplikasi (`backend/` dan `frontend/`), konfigurasi awal database, pengujian unit, serta area konfigurasi pipeline yang akan dilengkapi oleh tim terkait.

> Catatan: README ini sengaja dibuat sederhana sebagai panduan dasar. Anggota lain dipersilakan memperbarui, menambahkan diagram arsitektur, atau melengkapi bagian masing-masing melalui branch dan Pull Request ke `develop`.

## Tech Stack

| Bagian | Teknologi |
| --- | --- |
| Frontend | React + Vite + JavaScript |
| Backend | Node.js + Express + JavaScript |
| Database | PostgreSQL (`pg`) |
| Testing | Jest + Supertest |
| Metrics | `prom-client` (`/metrics`) |
| Logging | Structured JSON (`stdout`) |

## Struktur Folder Saat Ini

```text
nutech-kelompok4/
├── backend/
│   ├── db/
│   │   ├── init.sql              # Skema tabel products & orders
│   │   └── seed.sql              # Data awal produk (silakan tambah data di sini)
│   ├── src/
│   │   ├── app.js                # Konfigurasi Express & routes
│   │   ├── server.js             # Entry point server
│   │   ├── db.js                 # Koneksi PostgreSQL pool
│   │   ├── metrics.js            # Endpoint Prometheus /metrics
│   │   ├── middleware/
│   │   │   └── logger.js         # Structured JSON logger
│   │   └── routes/
│   │       ├── health.js         # GET /health
│   │       ├── products.js       # GET & POST /api/products
│   │       └── orders.js         # GET & POST /api/orders
│   ├── tests/                    # Unit test Jest + Supertest
│   ├── .env.example              # Contoh environment variables
│   ├── jest.config.js            # Konfigurasi Jest & threshold coverage
│   └── package.json
├── frontend/
│   ├── public/logo-nutech.svg    # Logo aplikasi & favicon
│   ├── src/
│   │   ├── config/storeInfo.js   # Teks statis, profil tim, & mapping gambar produk
│   │   ├── App.jsx               # Halaman utama, katalog, keranjang, checkout, tim
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js            # Proxy /api & /health ke backend lokal
│   └── package.json
├── sonar-project.properties      # Konfigurasi dasar SonarQube
├── .gitignore
└── README.md
```

## Kebutuhan Lokal

- Node.js (disarankan v18+) dan `npm`
- PostgreSQL aktif (bisa melalui Docker Desktop atau instalasi lokal)

## Cara Menjalankan Aplikasi (Windows PowerShell)

### 1. Siapkan Database PostgreSQL

Pastikan PostgreSQL berjalan, lalu buat database dan jalankan file skema serta data awal:

- Skema: `backend/db/init.sql`
- Data awal: `backend/db/seed.sql`

Atau jika menggunakan Docker Desktop untuk dev lokal (tanpa perlu di-commit ke repo):

```powershell
docker run --name nutech-pg -e POSTGRES_DB=nutech_db -e POSTGRES_USER=nutech_user -e POSTGRES_PASSWORD=nutech_dev_password -p 5432:5432 -d postgres:16-alpine
```

### 2. Jalankan Backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run dev
```

Backend berjalan di `http://localhost:3000`.

### 3. Jalankan Frontend

Buka terminal baru:

```powershell
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`.

### 4. Build Production Frontend

```powershell
cd frontend
npm run build
```

Hasil build statis berada di `frontend/dist/`.

## Menjalankan Unit Test & Coverage

```powershell
cd backend
npm test
npm run test:coverage
```

Test memakai mock untuk koneksi database sehingga tetap bisa berjalan tanpa PostgreSQL aktif. Laporan coverage tersimpan di `backend/coverage/lcov.info`.

## Endpoint Utama Backend

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/health` | Cek status aplikasi, koneksi DB, `environment`, dan `version` |
| GET | `/metrics` | Metrik Prometheus (`prom-client`) |
| GET | `/api/products` | Ambil daftar produk (mendukung `?search=`) |
| POST | `/api/products` | Tambah produk baru |
| GET | `/api/orders` | Ambil riwayat pesanan |
| POST | `/api/orders` | Buat pesanan baru |

## Environment Variables Backend

Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan nilainya:

- `PORT` (default `3000`)
- `CORS_ORIGIN` (contoh dev: `http://localhost:5173`)
- `DEPLOY_ENV` (`development`, `staging`, atau `production`)
- `APP_VERSION` (contoh: `1.0.0`)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`

## Alur Kontribusi (GitFlow)

- Jangan push langsung ke `main` atau `develop`.
- Buat branch baru dari `develop` (contoh: `feature/nama-fitur` atau `docs/update-readme`).
- Gunakan Pull Request menuju `develop` dan merge dengan **Create a merge commit**.
- Jangan commit file `.env`, `node_modules/`, `dist/`, atau `coverage/`.

## Checklist Bagian yang Akan Dilengkapi Tim

- [ ] **Arsitektur & Diagram Sistem** (`docs/`)
- [ ] **Docker Multi-Stage & Compose Aplikasi** (`Dockerfile`, `docker-compose.app.yml`, `nginx/`)
- [ ] **CI/CD Jenkins & SonarQube** (`Jenkinsfile`, screenshot Quality Gate, cara trigger pipeline)
- [ ] **Ansible & Vault** (`ansible/inventory/`, `ansible/playbooks/`, `group_vars/`, `host_vars/`)
- [ ] **Monitoring** (`docker-compose.monitoring.yml`, Prometheus, Alertmanager, Grafana)
- [ ] **Logging** (`docker-compose.logging.yml`, Filebeat, Logstash, Elasticsearch, Kibana)
- [ ] **Data Produk Tambahan** (`backend/db/seed.sql`)
- [ ] **Teks & Informasi Toko / Tim** (`frontend/src/config/storeInfo.js`)

## Kontainerisasi Backend (Docker)

### `backend/Dockerfile`

Dockerfile backend digunakan untuk membangun Docker Image yang berisi aplikasi backend beserta kebutuhan untuk menjalankannya. Dengan Docker, aplikasi backend dapat dijalankan dalam container sehingga lingkungan aplikasi lebih konsisten dan memudahkan proses deployment.

Fungsi utama Dockerfile backend:
- Menentukan base image sebagai lingkungan untuk menjalankan aplikasi Node.js.
- Mengatur direktori kerja aplikasi di dalam container.
- Menyalin file aplikasi backend ke dalam container.
- Menginstal dependency berdasarkan konfigurasi `package.json`.
- Menentukan perintah untuk menjalankan aplikasi backend.

Lokasi Dockerfile: `backend/Dockerfile`.

## Kontainerisasi Frontend (Docker & Nginx)

### `frontend/Dockerfile`
Menggunakan **multi-stage build** agar image production lebih kecil dan aman:
- **Stage `build` (`node:22-alpine`)**: memasang dependensi (`npm install --no-audit --no-fund`) lalu membangun aplikasi React + Vite (`npm run build`) ke folder `/app/dist`.
- **Stage `runtime` (`nginxinc/nginx-
unprivileged:1.27-alpine`)**: berjalan sebagai *non-root user* pada port `8080`, hanya menyalin `nginx.conf` dan artifact `/app/dist` tanpa membawa *source code* atau *build tools*.
- **`HEALTHCHECK`**: memeriksa status layanan secara berkala ke `http://127.0.0.1:8080/` (interval `30s`, timeout `5s`, start period `10s`, retries `3`).

### `frontend/nginx.conf`
Konfigurasi Nginx untuk melayani frontend sekaligus meneruskan request ke backend:
- Menyajikan aset statis React/SPA dari `/usr/share/nginx/html` dengan `try_files $uri $uri/ /index.html;`.
- Meneruskan (*reverse proxy*) path `/api/`, `/health`, dan `/metrics` ke `http://backend:3000`.
- Menambahkan proteksi dasar: `server_tokens off`, batas ukuran body `1m`, serta header keamanan `X-Content-Type-Options`, `Referrer-Policy`, dan `X-Frame-Options`.



## Logging (ELK + Filebeat)

Alur: Filebeat -> Logstash -> Elasticsearch -> Kibana

Jalankan aplikasi (`docker-compose.app.yml`) terlebih dahulu, lalu:

```powershell
docker compose -f docker-compose.logging.yml up -d
docker compose -f docker-compose.logging.yml ps
```

Buka http://localhost:5601, buat Data View `nutech-logs-*`, lalu lihat log di Discover.

Catatan: security Elastic dimatikan, hanya untuk lokal.

## Dokumentasi & Langkah Demo

Bagian ini dirangkum sebagai panduan singkat untuk demo dan laporan proyek **NuTech Digital (Kelompok 4G / 4Cihuy)**.

### Langkah Menjalankan Aplikasi (Demo)
1. **Backend:** Masuk ke folder `backend/`, jalankan `npm install`, atur file `.env` sesuai konfigurasi PostgreSQL, lalu jalankan server.
2. **Frontend:** Masuk ke folder `frontend/`, jalankan `npm install`, lalu jalankan `npm run dev` untuk membuka antarmuka web.
3. **Database:** Pastikan database PostgreSQL sudah aktif dan data awal dari `backend/db/seed.sql` sudah dimasukkan.

### Catatan Dokumentasi (Munir)
* **Pembaruan Profil Tim:** Foto profil anggota Munir di `frontend/src/config/storeInfo.js` telah diperbarui menggunakan tautan Google Drive publik.
* **Struktur Laporan:** Dokumentasi tambahan dan diagram pendukung akan ditempatkan pada folder `docs/`.

