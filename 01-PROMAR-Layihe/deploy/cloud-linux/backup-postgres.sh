#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${PROMAR_BACKUP_DIR:-/var/backups/promar}"
RETENTION_DAYS="${PROMAR_BACKUP_RETENTION_DAYS:-30}"
DB_NAME="${PGDATABASE:-promar}"
DB_HOST="${PGHOST:-}"
DB_PORT="${PGPORT:-}"
DB_USER="${PGUSER:-}"

usage() {
  cat <<'EOF'
Usage: backup-postgres.sh [options]

Creates a verified PostgreSQL custom-format backup (.dump + .sha256) and prunes
expired backups older than retention days. Standard PG* environment variables
(PGHOST, PGPORT, PGUSER, PGPASSWORD, PGPASSFILE, PGDATABASE) are respected.

Options:
  -d, --database <name>       Database name (default: $PGDATABASE or promar)
  -H, --host <host>           PostgreSQL host (default: $PGHOST)
  -p, --port <port>           PostgreSQL port (default: $PGPORT)
  -U, --username <user>       PostgreSQL user (default: $PGUSER)
  -o, --out-dir <dir>         Backup directory (default: $PROMAR_BACKUP_DIR or /var/backups/promar)
  -r, --retention-days <n>    Retention period in days, 0 disables pruning (default: 30)
  -h, --help                  Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -d|--database)
      DB_NAME="$2"
      shift 2
      ;;
    -H|--host)
      DB_HOST="$2"
      shift 2
      ;;
    -p|--port)
      DB_PORT="$2"
      shift 2
      ;;
    -U|--username)
      DB_USER="$2"
      shift 2
      ;;
    -o|--out-dir)
      BACKUP_DIR="$2"
      shift 2
      ;;
    -r|--retention-days)
      RETENTION_DAYS="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if ! [[ "${RETENTION_DAYS}" =~ ^[0-9]+$ ]]; then
  echo "Error: --retention-days must be a non-negative integer." >&2
  exit 2
fi

for bin in pg_dump pg_restore sha256sum; do
  if ! command -v "${bin}" >/dev/null 2>&1; then
    echo "Error: required binary '${bin}' not found in PATH." >&2
    exit 1
  fi
done

umask 077
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}" 2>/dev/null || true

TIMESTAMP="$(date -u +%Y%m%d-%H%M%SZ)"
BASE_NAME="promar-${DB_NAME}-${TIMESTAMP}.dump"
FINAL_FILE="${BACKUP_DIR}/${BASE_NAME}"
TMP_FILE="${BACKUP_DIR}/.${BASE_NAME}.tmp.$$"

cleanup() {
  rm -f "${TMP_FILE}"
}
trap cleanup EXIT

PG_ARGS=(--format=custom --compress=6 --no-owner --no-privileges)
[[ -n "${DB_HOST}" ]] && PG_ARGS+=(--host="${DB_HOST}")
[[ -n "${DB_PORT}" ]] && PG_ARGS+=(--port="${DB_PORT}")
[[ -n "${DB_USER}" ]] && PG_ARGS+=(--username="${DB_USER}")

pg_dump "${PG_ARGS[@]}" --file="${TMP_FILE}" "${DB_NAME}"

# Verify archive structure before publishing it as a completed backup.
pg_restore --list "${TMP_FILE}" >/dev/null

chmod 600 "${TMP_FILE}"
mv "${TMP_FILE}" "${FINAL_FILE}"
trap - EXIT

(
  cd "${BACKUP_DIR}"
  sha256sum "${BASE_NAME}" > "${BASE_NAME}.sha256"
  chmod 600 "${BASE_NAME}.sha256"
)

if [[ "${RETENTION_DAYS}" -gt 0 ]]; then
  find "${BACKUP_DIR}" -maxdepth 1 -type f \( -name "promar-*.dump" -o -name "promar-*.dump.sha256" \) \
    -mtime "+${RETENTION_DAYS}" -delete
fi

echo "BACKUP_FILE=${FINAL_FILE}"
