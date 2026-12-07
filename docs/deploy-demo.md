# Demo na serwerze (Hetzner)

Publiczne demo Linkera z atrapą BaseLinkera i danymi z seeda, obok innych projektów na tym samym serwerze. Domena w przykładach: `linker-demo.duckdns.org`. Komendy na serwerze wykonujesz jako `root`.

## Jak to działa

```text
push do main ─> GitHub Actions: lint, typecheck, testy
                 └─> obrazy ghcr.io/mkabaja/linker-app i linker-ocr
                      └─> SSH: /var/www/linker/deploy.sh (pull, migracje, restart)

przeglądarka ── HTTPS ──> nginx na hoście ──> 127.0.0.1:3100 (kontener app: next start)
                                               ├─ demo-services: atrapa BaseLinkera na 127.0.0.1:4010
                                               ├─ ocr: RapidOCR na 127.0.0.1:3201
                                               └─ postgres: baza linker_demo, bez portu na zewnątrz
```

- `demo-services` i `ocr` dzielą sieć z kontenerem `app` (`network_mode: service:app`), więc `127.0.0.1` działa tak samo jak lokalnie. Seed odmawia pracy, gdy BaseLinker nie jest na `127.0.0.1`.
- Serwer niczego nie buduje, tylko pobiera gotowe obrazy.
- Na serwerze są tylko `compose.demo.yaml`, `.env` i `deploy.sh`, bez klonu repo.

## Pierwsze uruchomienie

### 1. Domena

Na DuckDNS (osobne konto) subdomena `linker-demo` wskazuje IP serwera.

### 2. Katalog i pliki

```bash
mkdir -p /var/www/linker
```

Z komputera z repo:

```bash
scp compose.demo.yaml root@SERWER:/var/www/linker/
```

### 3. `.env`

```bash
cd /var/www/linker
DB_PASSWORD=$(openssl rand -hex 24)
cat > .env <<EOF
COMPOSE_FILE=compose.demo.yaml
POSTGRES_USER=linker
POSTGRES_PASSWORD=${DB_PASSWORD}
POSTGRES_DB=linker_demo
DATABASE_URL=postgres://linker:${DB_PASSWORD}@postgres:5432/linker_demo
BASELINKER_TOKEN=demo-token
BASELINKER_ENDPOINT=http://127.0.0.1:4010/connector.php
RETURNS_SYNC_ENABLED=true
SHOP_PROFILE=demo
DEMO_MODE=true
DEMO_USER_EMAIL=demo@linker.local
DEMO_USER_PASSWORD=
EOF
chmod 600 .env
```

`DEMO_USER_PASSWORD` uzupełnij hasłem konta demo. Jest pokazywane na ekranie logowania, więc nie może to być żadne prawdziwe hasło.

### 4. Logowanie do GHCR

Obrazy są prywatne. Na GitHubie utwórz token classic tylko z uprawnieniem `read:packages`, potem:

```bash
docker login ghcr.io -u MKabaja
```

Jako hasło podaj token.

### 5. Skrypt aktualizacji

```bash
cat > /var/www/linker/deploy.sh <<'EOF'
#!/bin/sh
set -eu
cd /var/www/linker
docker compose pull
docker compose up -d --wait postgres
docker compose run --rm --no-deps app npm run db:migrate
docker compose up -d --remove-orphans
docker image prune -f
EOF
chmod 700 /var/www/linker/deploy.sh
```

### 6. Pierwszy start i seed

Najpierw musi przejść workflow `Deploy demo` (obrazy w GHCR). Potem:

```bash
/var/www/linker/deploy.sh
docker compose exec -T app npm run seed
```

### 7. Certyfikat (acme.sh, osobna konfiguracja)

```bash
export DuckDNS_Token='TOKEN_KONTA_LINKERA'
~/.acme.sh/acme.sh --issue --dns dns_duckdns -d linker-demo.duckdns.org \
    --config-home /root/.acme-linker --server letsencrypt
chmod 700 /root/.acme-linker
~/.acme.sh/acme.sh --install-cert -d linker-demo.duckdns.org --ecc \
    --config-home /root/.acme-linker \
    --fullchain-file /etc/nginx/ssl/linker-fullchain.cer \
    --key-file /etc/nginx/ssl/linker.key \
    --reloadcmd 'systemctl reload nginx'
```

### 8. nginx

```bash
cat > /etc/nginx/sites-available/linker <<'EOF'
server {
    listen 80;
    server_name linker-demo.duckdns.org;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name linker-demo.duckdns.org;

    ssl_certificate /etc/nginx/ssl/linker-fullchain.cer;
    ssl_certificate_key /etc/nginx/ssl/linker.key;

    client_max_body_size 5m;

    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
ln -s /etc/nginx/sites-available/linker /etc/nginx/sites-enabled/linker
nginx -t && systemctl reload nginx
```

### 9. Cron

```bash
crontab -e
```

Dopisz:

```text
56 20 * * * "/root/.acme.sh"/acme.sh --cron --home "/root/.acme.sh" --config-home "/root/.acme-linker" > /dev/null
0 4 * * * cd /var/www/linker && docker compose exec -T app npm run seed >> /var/log/linker-seed.log 2>&1
```

Pierwszy wiersz odnawia certyfikat, drugi codziennie o 4:00 przywraca dane demo.

### 10. Automatyczny deploy

Klucz tylko dla GitHub Actions, na serwerze:

```bash
ssh-keygen -t ed25519 -N '' -C github-actions-linker -f /root/linker-deploy-key
echo "command=\"/var/www/linker/deploy.sh\",restrict $(cat /root/linker-deploy-key.pub)" >> /root/.ssh/authorized_keys
cat /root/linker-deploy-key
rm /root/linker-deploy-key /root/linker-deploy-key.pub
```

`restrict` wyłącza przekierowania portów i terminal, a `command=` sprawia, że ten klucz uruchamia wyłącznie `deploy.sh`.

W repo na GitHubie, Settings → Secrets and variables → Actions:

| Sekret | Wartość |
|---|---|
| `DEMO_SSH_HOST` | IP serwera |
| `DEMO_SSH_KEY` | klucz prywatny z `cat` powyżej |
| `DEMO_SSH_KNOWN_HOSTS` | wynik `ssh-keyscan -t ed25519 IP_SERWERA` z twojego komputera |

## Aktualizacja

Każdy push do `main` po zielonych testach wdraża się sam. Ręcznie: Actions → `Deploy demo` → `Run workflow` albo `/var/www/linker/deploy.sh` na serwerze. Zmiana `compose.demo.yaml` wymaga ponownego `scp` (krok 2).

Powrót do poprzedniej wersji: w `compose.demo.yaml` na serwerze zamień `:latest` na `:<sha commita>` i uruchom `docker compose up -d`.

## Gdy coś nie działa

| Objaw | Co sprawdzić |
|---|---|
| 502 z nginx | `docker compose ps`, `docker compose logs app` |
| Skaner nie czyta etykiet | `docker compose logs ocr` (bez OCR działa zapasowy tesseract.js) |
| Brak zamówień po seedzie | `docker compose logs demo-services`, potem seed jeszcze raz |
| Deploy w Actions odrzucony | sekrety, wpis w `authorized_keys`, `docker login ghcr.io` na serwerze |

Nie używaj `docker compose down -v`, bo usuwa wolumen z bazą.
