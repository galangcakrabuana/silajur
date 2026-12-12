# Deploy SiLajur (Docker Compose)

Arsitektur: satu domain/IP, Nginx menyajikan frontend dan meneruskan `/api`
serta `/storage` ke Laravel. AI berjalan di jaringan internal Compose.

## 1. Prasyarat server
- Ubuntu 22.04/24.04, 2 vCPU / 4 GB RAM minimum.
- Docker Engine + Compose v2.
- Port 80 (dan 443 jika memakai domain) dibuka di firewall/cloud security group.

## 2. Siapkan file environment
```bash
cp deploy/compose.env.example .env
cp deploy/backend.env.example backend/.env
```

Isi:
- `.env` → `DB_PASSWORD`, `AI_API_KEY` (acak, kuat).
- `backend/.env` → `APP_KEY` (`openssl rand -base64 32` lalu awali `base64:`),
  `APP_URL`, `DB_PASSWORD`, `AI_API_KEY` (sama dengan `.env`).

```bash
mkdir -p data/storage
sudo chown -R 33:33 data/storage
```

## 3. Build & jalankan
```bash
sudo docker compose -f docker-compose.prod.yml build
sudo docker compose -f docker-compose.prod.yml up -d
```

## 4. Migrasi & seed (sekali)
```bash
sudo docker compose -f docker-compose.prod.yml run --rm backend php artisan migrate --force --seed
sudo docker compose -f docker-compose.prod.yml exec backend php artisan storage:link
```

## 5. Verifikasi
```bash
curl -I http://127.0.0.1/
curl http://127.0.0.1/api/v1/internal/reports   # 401 tanpa token = normal
sudo docker compose -f docker-compose.prod.yml exec backend php artisan about
```

## 6. Update aplikasi
```bash
git pull   # atau rsync kode terbaru
sudo docker compose -f docker-compose.prod.yml build
sudo docker compose -f docker-compose.prod.yml up -d
sudo docker compose -f docker-compose.prod.yml exec backend php artisan migrate --force
```

## Domain & HTTPS (Caddy)
Caddy sudah disertakan dan menerbitkan sertifikat Let's Encrypt otomatis.

1. Di DNS provider (mis. Hostinger), buat A record:
   - `@` → IP server
   - `www` → IP server
2. Di root `.env`, set `DOMAIN=domainkamu.com`.
3. Di `backend/.env`, set `APP_URL=https://domainkamu.com`.
4. Terapkan:
   ```bash
   sudo docker compose -f docker-compose.prod.yml up -d --force-recreate caddy backend
   ```
5. Pastikan port 80 & 443 terbuka. Caddy akan menerbitkan dan memperbarui
   sertifikat secara otomatis.

Hostname sementara tanpa domain: `43-129-36-57.sslip.io` (mengarah ke IP server).

## Catatan
- Upload foto disimpan di `./data/storage` (bind mount), backup folder ini + volume `silajur_dbdata`.
- `AI_API_KEY` harus sama di `.env` (Compose) dan `backend/.env`.
- Jangan pakai Cloudflare mode "Flexible" (redirect loop); gunakan "Full (strict)".
