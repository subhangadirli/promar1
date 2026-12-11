#!/usr/bin/env bash
set -euo pipefail

# End-to-end verification for P3-2 (Linux Cloud deployment package):
# 1. Runs publish.sh to build unified Promar.Cloud.Api + Promar.BackOffice (wwwroot/)
# 2. Boots an isolated PostgreSQL instance and starts the published binary in Production mode
# 3. Verifies bundled SPA, /api/health, /api/health/ready, HTTPS reverse-proxy Secure cookie & headers
# 4. Seeds real products, employees, and a sale via API
# 5. Runs backup-postgres.sh and restore-postgres.sh into a fresh database
# 6. Restarts the published binary against the restored DB and verifies login + all data survived

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/promar-p3-verify-XXXXXX")"
PUBLISH_DIR="${WORK_DIR}/published"
BACKUP_DIR="${WORK_DIR}/backups"
PG_DATA="${WORK_DIR}/pgdata"
PG_SOCK="${WORK_DIR}/pgsock"
PG_PID=""
API_PID=""

cleanup() {
  if [[ -n "${API_PID}" ]] && kill -0 "${API_PID}" 2>/dev/null; then
    kill "${API_PID}" 2>/dev/null || true
    wait "${API_PID}" 2>/dev/null || true
  fi
  if [[ -n "${PG_PID}" ]] && kill -0 "${PG_PID}" 2>/dev/null; then
    kill "${PG_PID}" 2>/dev/null || true
    wait "${PG_PID}" 2>/dev/null || true
  fi
  rm -rf "${WORK_DIR}"
}
trap cleanup EXIT

pick_port() {
  node -e '
    const net = require("node:net");
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      console.log(s.address().port);
      s.close();
    });
  '
}

wait_for_http() {
  local url="$1"
  local attempts=60
  while (( attempts > 0 )); do
    if node -e "fetch('${url}').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 0.25
    attempts=$((attempts - 1))
  done
  echo "Timed out waiting for ${url}" >&2
  return 1
}

echo "==> Step 1: Running publish.sh --no-restore..."
"${SCRIPT_DIR}/publish.sh" --no-restore --output "${PUBLISH_DIR}"

echo "==> Step 2: Starting isolated PostgreSQL..."
mkdir -p "${PG_SOCK}" "${BACKUP_DIR}"
PG_PORT="$(pick_port)"
initdb -D "${PG_DATA}" -U promar_verify --auth=trust --encoding=UTF8 --no-locale >/dev/null
postgres -D "${PG_DATA}" -h 127.0.0.1 -p "${PG_PORT}" -k "${PG_SOCK}" \
  -c listen_addresses=127.0.0.1 -c max_connections=20 -c fsync=off \
  >"${WORK_DIR}/postgres.log" 2>&1 &
PG_PID=$!

for _ in $(seq 1 40); do
  if psql -h 127.0.0.1 -p "${PG_PORT}" -U promar_verify -d postgres -c "SELECT 1;" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

psql -h 127.0.0.1 -p "${PG_PORT}" -U promar_verify -d postgres -v ON_ERROR_STOP=1 \
  -c "CREATE DATABASE promar_live ENCODING 'UTF8';" >/dev/null

POS_KEY="$(node -e 'console.log(require("node:crypto").randomBytes(24).toString("hex"))')"
ADMIN_PASS="PromarPilot#2026!"

start_published_api() {
  local db_name="$1"
  local api_port="$2"
  local log_file="$3"
  (
    cd "${PUBLISH_DIR}"
    ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS="http://127.0.0.1:${api_port}" \
    ConnectionStrings__Promar="Host=127.0.0.1;Port=${PG_PORT};Username=promar_verify;Database=${db_name}" \
    Cloud__PosKey="${POS_KEY}" \
    Cloud__BootstrapAdminLogin="admin" \
    Cloud__BootstrapAdminPassword="${ADMIN_PASS}" \
    Cloud__BootstrapAdminName="Pilot Admin" \
    exec dotnet "${PUBLISH_DIR}/Promar.Cloud.Api.dll" >"${log_file}" 2>&1
  ) &
  API_PID=$!
  wait_for_http "http://127.0.0.1:${api_port}/api/health/ready"
}

stop_published_api() {
  if [[ -n "${API_PID}" ]] && kill -0 "${API_PID}" 2>/dev/null; then
    kill "${API_PID}" 2>/dev/null || true
    wait "${API_PID}" 2>/dev/null || true
  fi
  API_PID=""
}

echo "==> Step 3: Starting published Promar.Cloud.Api (Production + bundled wwwroot)..."
API_PORT="$(pick_port)"
start_published_api "promar_live" "${API_PORT}" "${WORK_DIR}/api-live.log"

echo "==> Step 4: Verifying bundled SPA, reverse-proxy Secure cookies, readiness & seeding data..."
API_URL="http://127.0.0.1:${API_PORT}" POS_KEY="${POS_KEY}" ADMIN_PASS="${ADMIN_PASS}" node - <<'NODE'
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const base = process.env.API_URL;
const posKey = process.env.POS_KEY;
const adminPass = process.env.ADMIN_PASS;

(async () => {
  // 1. Bundled React Back-office HTML + security headers
  const rootRes = await fetch(`${base}/`);
  assert.equal(rootRes.status, 200);
  const html = await rootRes.text();
  assert.match(html, /<!doctype html>/i);
  assert.equal(rootRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(rootRes.headers.get("x-frame-options"), "DENY");
  assert.equal(rootRes.headers.get("cache-control"), "no-cache");

  // 2. Liveness & PostgreSQL readiness
  const health = await (await fetch(`${base}/api/health`)).json();
  assert.equal(health.status, "ok");
  const readyRes = await fetch(`${base}/api/health/ready`);
  assert.equal(readyRes.status, 200);
  assert.equal(readyRes.headers.get("cache-control"), "no-store");
  assert.deepEqual(await readyRes.json(), { status: "ready", database: "postgresql" });

  // 3. Login behind simulated HTTPS reverse proxy (loopback X-Forwarded-Proto: https)
  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-Proto": "https",
      "X-Forwarded-For": "203.0.113.42"
    },
    body: JSON.stringify({ login: "admin", password: adminPass })
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get("set-cookie") || "";
  assert.match(setCookie, /promar_session=/);
  assert.match(setCookie, /httponly/i);
  assert.match(setCookie, /samesite=strict/i);
  assert.match(setCookie, /;\s*secure/i, `Expected Secure cookie behind HTTPS proxy, got: ${setCookie}`);
  const session = await loginRes.json();
  assert.ok(session.token);

  // 4. Seed product + employee + sale for backup/restore proof
  const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session.token}`
  };

  const productRes = await fetch(`${base}/api/products`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      name: "P3 Dolma Test",
      category: "İsti yeməklər",
      price: 12.50,
      sendToKitchen: true,
      active: true
    })
  });
  assert.equal(productRes.status, 201);
  const product = await productRes.json();

  const empRes = await fetch(`${base}/api/employees`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      name: "Leyla Həsənova",
      job: "Ofisiant",
      department: "Zal",
      phone: "+994501112233",
      active: true
    })
  });
  assert.equal(empRes.status, 201);

  const saleId = randomUUID();
  const saleRes = await fetch(`${base}/api/sales`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Promar-Key": posKey },
    body: JSON.stringify({
      id: saleId,
      tableId: 3,
      closedAt: new Date().toISOString(),
      paymentMethod: "card",
      total: 25.00,
      waiterName: "Leyla Həsənova",
      lines: [
        { productId: product.id, name: product.name, quantity: 2, unitPrice: 12.50 }
      ]
    })
  });
  assert.equal(saleRes.status, 201);
})();
NODE

echo "==> Step 5: Running backup-postgres.sh..."
BACKUP_OUT="$(
  PGHOST=127.0.0.1 PGPORT="${PG_PORT}" PGUSER=promar_verify PGDATABASE=promar_live \
  "${SCRIPT_DIR}/backup-postgres.sh" --out-dir "${BACKUP_DIR}" --retention-days 14
)"
DUMP_PATH="${BACKUP_OUT#BACKUP_FILE=}"
if [[ ! -f "${DUMP_PATH}" || ! -f "${DUMP_PATH}.sha256" ]]; then
  echo "Backup artifacts missing: ${DUMP_PATH}" >&2
  exit 1
fi
echo "    Created verified backup: $(basename "${DUMP_PATH}")"

stop_published_api

echo "==> Step 6: Restoring backup into brand-new database 'promar_restored'..."
PGHOST=127.0.0.1 PGPORT="${PG_PORT}" PGUSER=promar_verify \
  "${SCRIPT_DIR}/restore-postgres.sh" --file "${DUMP_PATH}" --target-db promar_restored --create-db

echo "==> Step 7: Starting published API on restored DB and verifying all data..."
RESTORE_PORT="$(pick_port)"
start_published_api "promar_restored" "${RESTORE_PORT}" "${WORK_DIR}/api-restored.log"

API_URL="http://127.0.0.1:${RESTORE_PORT}" ADMIN_PASS="${ADMIN_PASS}" node - <<'NODE'
const assert = require("node:assert/strict");
const base = process.env.API_URL;
const adminPass = process.env.ADMIN_PASS;

(async () => {
  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login: "admin", password: adminPass })
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();
  const headers = { Authorization: `Bearer ${token}` };

  const catalog = await (await fetch(`${base}/api/catalog`, { headers })).json();
  assert.ok(catalog.some(p => p.name === "P3 Dolma Test" && p.price === 12.5), "Restored product missing");

  const employees = await (await fetch(`${base}/api/employees`, { headers })).json();
  assert.ok(employees.some(e => e.name === "Leyla Həsənova"), "Restored employee missing");

  const sales = await (await fetch(`${base}/api/sales`, { headers })).json();
  assert.ok(sales.some(s => s.tableId === 3 && s.total === 25 && s.waiterName === "Leyla Həsənova"), "Restored sale missing");
})();
NODE

echo "PASS: Linux cloud publish + bundled SPA + HTTPS proxy headers + PostgreSQL backup/restore verified."
