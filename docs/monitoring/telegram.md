# Telegram untuk NuTech

Secara default, alert hanya muncul di http://127.0.0.1:9093. Untuk mengaktifkan
Telegram, jalankan langkah berikut dari root repo setelah tujuan disetujui tim.

**Untuk ketua tim** — siapkan `secrets/telegram/bot_token` dan
`secrets/telegram/chat_id` di mesin deployment. Langkah 3 membuat kedua file
jika belum ada. Jika file sudah ada, pastikan isinya milik tim karena skrip
melewati file lama. Biarkan path di YAML tetap seperti semula.

1. Buat bot melalui [BotFather](https://t.me/BotFather) dan tambahkan ke grup
   tujuan dengan izin mengirim pesan. Untuk chat pribadi, mulai chat dengan bot.
2. Gunakan ID numerik chat dari Telegram (`message.chat.id` pada update bot).
   Pertahankan tanda minus untuk grup. ID acak atau file `chat_id.dummy`
   hanya untuk tes offline. Jangan gunakan sebagai tujuan asli.
3. Simpan token dan ID di file lokal yang diabaikan Git. Contoh berikut
   meminta input tanpa menampilkannya dan tidak menimpa file yang sudah ada.

```bash
python3 - <<'PY'
from pathlib import Path
from getpass import getpass
import os

root = Path("secrets")
root.mkdir(mode=0o700, exist_ok=True)
if root.stat().st_mode & 0o077:
    raise SystemExit("Batasi akses folder secrets ke pemilik dulu.")
folder = root / "telegram"
folder.mkdir(mode=0o755, exist_ok=True)
for key in ("chat_id", "bot_token"):
    path = folder / key
    if path.exists():
        continue
    value = getpass(key + ": ").strip()
    if not value or (key == "chat_id" and not int(value)):
        raise SystemExit("Nilai tidak valid.")
    with path.open("x") as f:
        f.write(value)
        f.flush()
        os.fchmod(f.fileno(), 0o444)
PY
```

Folder induk privat membatasi akses di laptop. Hanya subfolder Telegram
yang dipasang ke Alertmanager agar proses non-root dapat membaca kedua file.

4. Set variabel berikut untuk perintah Compose di sesi terminal ini.
   Gunakan file override lokal yang sama jika sebelumnya dipakai untuk IPAM.
   Perintah ini dapat membuat ulang Alertmanager dan mengirim alert aktif.

```bash
export NUTECH_ALERTMANAGER_CONFIG=alertmanager.telegram.yml
docker compose -f docker-compose.monitoring.yml up -d --no-deps alertmanager
```

Periksa pesan FIRING dan RESOLVED di chat yang disepakati saat uji gangguan.
Untuk kembali ke mode lokal, set `NUTECH_ALERTMANAGER_CONFIG=alertmanager.yml`
di sumber konfigurasi deployment dan jalankan
`export NUTECH_ALERTMANAGER_CONFIG=alertmanager.yml` di terminal yang sama
sebelum mengulangi perintah Compose. Jika variabel juga diatur di `.env`,
menghapusnya dari sesi terminal saja masih membuat Compose membaca nilai di `.env`.
Jangan masukkan token atau chat ID asli ke Git.
