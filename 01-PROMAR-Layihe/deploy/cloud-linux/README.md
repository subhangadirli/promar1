# PROMAR Restoran — Linux Bulud Server Yerləşdirmə Paketi (`P3-2`)

Bu qovluq `Promar.Cloud.Api` (.NET 10) və `Promar.BackOffice` (React/Vite) tətbiqlərini vahid paket kimi Linux serverdə yerləşdirmək, HTTPS arxasında işlətmək və gündəlik PostgreSQL ehtiyat nüsxəsi (backup/restore) qurmaq üçün hazırdır.

## Tərkib

| Fayl | Təyinat |
|---|---|
| `publish.sh` | Tək əmr ilə `Promar.BackOffice/dist` + `Promar.Cloud.Api` → `wwwroot/` daxil vahid Linux buraxılışı yaradır |
| `Containerfile` | Multi-stage **Podman** (OCI) imici (Node 24 build → .NET 10 publish → non-root ASP.NET 10 runtime) |
| `podman-compose.yml` | `PostgreSQL 17` + `Promar.Cloud.Api` Podman Compose steki (yalnız `127.0.0.1:5081` açıqdır) |
| `systemd/promar-cloud.service` | Təhlükəsizliyi gücləndirilmiş `systemd` servis faylı |
| `systemd/promar-backup.service` / `.timer` | Hər gecə saat `03:30`-da avtomatik `pg_dump` ehtiyat nüsxəsi |
| `systemd/cloud.env.example` | İstehsalat mühit dəyişənləri şablonu (heç bir real parol/açar yoxdur) |
| `proxy/Caddyfile.example` | Avtomatik Let's Encrypt HTTPS reverse proxy (tövsiyə olunur) |
| `proxy/nginx-promar.conf.example` | Nginx HTTPS reverse proxy nümunəsi |
| `backup-postgres.sh` | Sıxılmış `pg_dump` + `pg_restore --list` yoxlaması + `.sha256` + köhnə faylların təmizlənməsi |
| `restore-postgres.sh` | SHA-256 doğrulaması + tək tranzaksiyalı atomik PostgreSQL bərpası |
| `verify-backup-restore.sh` | İzolyasiya olunmuş PostgreSQL üzərində publish + HTTPS proxy + backup/restore avtomatik E2E sınağı |

---

## Variant A: Native `systemd` Yerləşdirməsi (Tövsiyə olunur)

### 1. Tələblər
- Linux server (Ubuntu 24.04 LTS / Debian 12 / Rocky Linux 9)
- `.NET 10` ASP.NET Core Runtime (`aspnetcore-runtime-10.0`)
- PostgreSQL 16/17 (`postgresql`, `postgresql-client`)
- Reverse proxy: **Caddy** (avtomatik SSL) və ya **Nginx + Certbot**

### 2. Vahid paketin yığılması (Build maşınında və ya serverdə)
```bash
./01-PROMAR-Layihe/deploy/cloud-linux/publish.sh
```
Çıxış qovluğu: `01-PROMAR-Layihe/artifacts/publish/cloud-linux/` (içində `Promar.Cloud.Api.dll` və `wwwroot/index.html`).

### 3. Server istifadəçisi, verilənlər bazası və konfiqurasiya
```bash
sudo useradd --system --home /opt/promar --shell /usr/sbin/nologin promar
sudo install -d -o promar -g promar -m 750 /opt/promar/cloud /opt/promar/scripts /var/backups/promar
sudo install -d -o root -g promar -m 750 /etc/promar

# PostgreSQL rolu və bazası (parolu güclü təsadüfi dəyərlə əvəzləyin)
sudo -u postgres psql -c "CREATE ROLE promar_app LOGIN PASSWORD 'REPLACE_WITH_STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE promar OWNER promar_app ENCODING 'UTF8';"

# Paketi və backup skriptlərini köçürün
sudo rsync -a --delete 01-PROMAR-Layihe/artifacts/publish/cloud-linux/ /opt/promar/cloud/
sudo install -o promar -g promar -m 750 01-PROMAR-Layihe/deploy/cloud-linux/backup-postgres.sh /opt/promar/scripts/
sudo install -o promar -g promar -m 750 01-PROMAR-Layihe/deploy/cloud-linux/restore-postgres.sh /opt/promar/scripts/
sudo chown -R promar:promar /opt/promar/cloud

# Mühit faylını hazırlayın və güclü açarlar generasiya edin (`openssl rand -hex 24`)
sudo cp 01-PROMAR-Layihe/deploy/cloud-linux/systemd/cloud.env.example /etc/promar/cloud.env
sudo chown root:promar /etc/promar/cloud.env
sudo chmod 640 /etc/promar/cloud.env
sudo nano /etc/promar/cloud.env
```

### 4. `systemd` servislərinin işə salınması
```bash
sudo cp 01-PROMAR-Layihe/deploy/cloud-linux/systemd/promar-cloud.service /etc/systemd/system/
sudo cp 01-PROMAR-Layihe/deploy/cloud-linux/systemd/promar-backup.service /etc/systemd/system/
sudo cp 01-PROMAR-Layihe/deploy/cloud-linux/systemd/promar-backup.timer /etc/systemd/system/

sudo systemctl daemon-reload
sudo systemctl enable --now promar-cloud.service
sudo systemctl enable --now promar-backup.timer

# Yoxlama
curl -fsS http://127.0.0.1:5081/api/health/ready
```

---

## Variant B: Podman Konteyner Yerləşdirməsi

```bash
cd 01-PROMAR-Layihe/deploy/cloud-linux
cp systemd/cloud.env.example .env
chmod 600 .env
# .env faylında bütün REPLACE_WITH_* dəyərlərini dəyişdirin
podman compose up -d --build
```
Və ya tək imic yığmaq üçün (`01-PROMAR-Layihe/` kökündən):
```bash
podman build -f deploy/cloud-linux/Containerfile -t promar-cloud:latest .
```

> **Vacib:** Konteyner yalnız `127.0.0.1:5081` portunu açır. Reverse proxy konteyner şəbəkəsi üzərindən qoşulursa, `.env` faylında `Cloud__TrustedProxies` dəyərini proxy IP/CIDR-inə uyğun saxlayın ki, `X-Forwarded-Proto: https` (Secure cookie) və real müştəri IP-si (rate-limit) düzgün işləsin.

---

## HTTPS Reverse Proxy və Firewall

1. `proxy/Caddyfile.example` (və ya `proxy/nginx-promar.conf.example`) faylında `pos.example.az` domenini real domeninizlə əvəzləyin.
2. Firewall-da yalnız `22` (SSH), `80` (ACME/redirect) və `443` (HTTPS) portlarını açıq saxlayın. `5081` (Cloud API) və `5432` (PostgreSQL) heç vaxt ictimai internetə açılmamalıdır.
3. İlk uğurlu Back-office girişindən sonra `/etc/promar/cloud.env` faylından `Cloud__BootstrapAdminPassword` dəyərini silib servisi yenidən başlada bilərsiniz (ilk istifadəçi artıq bazadadır).

---

## Ehtiyat Nüsxə (Backup) və Bərpa (Restore)

```bash
# Əl ilə dərhal ehtiyat nüsxə yaratmaq
sudo systemctl start promar-backup.service
ls -lh /var/backups/promar/

# Yeni test bazasına bərpa sınağı
PGHOST=127.0.0.1 PGPORT=5432 PGUSER=promar_app \
  /opt/promar/scripts/restore-postgres.sh \
  --file /var/backups/promar/promar-promar-YYYYMMDD-HHMMSSZ.dump \
  --target-db promar_restore_check \
  --create-db
```

### Avtomatik Doğrulama (Lokal Linux / CI)
```bash
./01-PROMAR-Layihe/deploy/cloud-linux/verify-backup-restore.sh
```
