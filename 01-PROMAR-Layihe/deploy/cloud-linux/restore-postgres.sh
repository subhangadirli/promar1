#!/usr/bin/env bash
set -euo pipefail

DUMP_FILE=""
TARGET_DB=""
DB_HOST="${PGHOST:-}"
DB_PORT="${PGPORT:-}"
DB_USER="${PGUSER:-}"
CREATE_DB="false"
CLEAN_FIRST="false"
VERIFY_CHECKSUM="true"

usage() {
  cat <<'EOF'
Usage: restore-postgres.sh --file <backup.dump> --target-db <db> [options]

Verifies checksum and archive integrity, then restores a PROMAR PostgreSQL custom
dump atomically (--single-transaction --exit-on-error).

Options:
  -f, --file <path>           Path to .dump backup file (required)
  -d, --target-db <name>      Target PostgreSQL database name (required)
  -H, --host <host>           PostgreSQL host (default: $PGHOST)
  -p, --port <port>           PostgreSQL port (default: $PGPORT)
  -U, --username <user>       PostgreSQL user (default: $PGUSER)
      --create-db             Create target database if it does not exist yet
      --clean                 Drop existing objects before restoring (destructive)
      --skip-checksum         Skip .sha256 verification if checksum file is absent
  -h, --help                  Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -f|--file)
      DUMP_FILE="$2"
      shift 2
      ;;
    -d|--target-db)
      TARGET_DB="$2"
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
    --create-db)
      CREATE_DB="true"
      shift
      ;;
    --clean)
      CLEAN_FIRST="true"
      shift
      ;;
    --skip-checksum)
      VERIFY_CHECKSUM="false"
      shift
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

if [[ -z "${DUMP_FILE}" || -z "${TARGET_DB}" ]]; then
  echo "Error: --file and --target-db are required." >&2
  usage >&2
  exit 2
fi

if [[ ! -f "${DUMP_FILE}" ]]; then
  echo "Error: dump file not found: ${DUMP_FILE}" >&2
  exit 1
fi

if ! [[ "${TARGET_DB}" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
  echo "Error: invalid database identifier '${TARGET_DB}'." >&2
  exit 2
fi

for bin in pg_restore psql sha256sum; do
  if ! command -v "${bin}" >/dev/null 2>&1; then
    echo "Error: required binary '${bin}' not found in PATH." >&2
    exit 1
  fi
done

CHECKSUM_FILE="${DUMP_FILE}.sha256"
if [[ -f "${CHECKSUM_FILE}" ]]; then
  echo "==> Verifying SHA-256 checksum..."
  (
    cd "$(dirname "${DUMP_FILE}")"
    sha256sum -c "$(basename "${CHECKSUM_FILE}")"
  )
elif [[ "${VERIFY_CHECKSUM}" == "true" ]]; then
  echo "Error: checksum file missing (${CHECKSUM_FILE}). Pass --skip-checksum to override." >&2
  exit 1
fi

echo "==> Verifying dump table of contents..."
pg_restore --list "${DUMP_FILE}" >/dev/null

CONN_ARGS=()
[[ -n "${DB_HOST}" ]] && CONN_ARGS+=(--host="${DB_HOST}")
[[ -n "${DB_PORT}" ]] && CONN_ARGS+=(--port="${DB_PORT}")
[[ -n "${DB_USER}" ]] && CONN_ARGS+=(--username="${DB_USER}")

if [[ "${CREATE_DB}" == "true" ]]; then
  EXISTS="$(psql "${CONN_ARGS[@]}" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '${TARGET_DB}';")"
  if [[ "${EXISTS}" != "1" ]]; then
    echo "==> Creating target database '${TARGET_DB}'..."
    psql "${CONN_ARGS[@]}" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"${TARGET_DB}\" ENCODING 'UTF8';"
  fi
fi

RESTORE_ARGS=(
  "${CONN_ARGS[@]}"
  --dbname="${TARGET_DB}"
  --no-owner
  --no-privileges
  --single-transaction
  --exit-on-error
)

if [[ "${CLEAN_FIRST}" == "true" ]]; then
  RESTORE_ARGS+=(--clean --if-exists)
fi

echo "==> Restoring into database '${TARGET_DB}'..."
pg_restore "${RESTORE_ARGS[@]}" "${DUMP_FILE}"
echo "==> Restore completed successfully into '${TARGET_DB}'."
