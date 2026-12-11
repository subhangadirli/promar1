#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
BACKOFFICE_DIR="${PROJECT_ROOT}/src/Promar.BackOffice"
CLOUD_API_CSPROJ="${PROJECT_ROOT}/src/Promar.Cloud.Api/Promar.Cloud.Api.csproj"

OUTPUT_DIR="${PROJECT_ROOT}/artifacts/publish/cloud-linux"
CONFIGURATION="Release"
RUNTIME=""
SELF_CONTAINED="false"
NO_RESTORE="false"
INSTALL_FRONTEND="false"

usage() {
  cat <<'EOF'
Usage: publish.sh [options]

Builds Promar.BackOffice (Vite dist/) and publishes Promar.Cloud.Api into a single
Linux deployment directory with Back-office static assets embedded in wwwroot/.

Options:
  -o, --output <dir>       Output directory (default: 01-PROMAR-Layihe/artifacts/publish/cloud-linux)
  -c, --configuration <c>  Build configuration (default: Release)
  -r, --runtime <rid>      Optional .NET RID (e.g., linux-x64, linux-arm64)
      --self-contained     Publish self-contained binary (requires --runtime)
      --no-restore         Pass --no-restore to dotnet publish (for offline builds)
      --install            Install Back-office dependencies before Vite build
  -h, --help               Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -o|--output)
      OUTPUT_DIR="$2"
      shift 2
      ;;
    -c|--configuration)
      CONFIGURATION="$2"
      shift 2
      ;;
    -r|--runtime)
      RUNTIME="$2"
      shift 2
      ;;
    --self-contained)
      SELF_CONTAINED="true"
      shift
      ;;
    --no-restore)
      NO_RESTORE="true"
      shift
      ;;
    --install)
      INSTALL_FRONTEND="true"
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

if [[ "${SELF_CONTAINED}" == "true" && -z "${RUNTIME}" ]]; then
  echo "Error: --self-contained requires --runtime <rid> (e.g., linux-x64)." >&2
  exit 2
fi

echo "==> [1/3] Building Promar.BackOffice production bundle..."
if command -v pnpm >/dev/null 2>&1; then
  if [[ "${INSTALL_FRONTEND}" == "true" || ! -d "${BACKOFFICE_DIR}/node_modules" ]]; then
    pnpm --dir "${BACKOFFICE_DIR}" install
  fi
  pnpm --dir "${BACKOFFICE_DIR}" run build
elif command -v npm >/dev/null 2>&1; then
  if [[ "${INSTALL_FRONTEND}" == "true" || ! -d "${BACKOFFICE_DIR}/node_modules" ]]; then
    npm --prefix "${BACKOFFICE_DIR}" ci
  fi
  npm --prefix "${BACKOFFICE_DIR}" run build
else
  echo "Error: neither pnpm nor npm is installed." >&2
  exit 1
fi

if [[ ! -f "${BACKOFFICE_DIR}/dist/index.html" ]]; then
  echo "Error: Back-office build did not produce dist/index.html." >&2
  exit 1
fi

echo "==> [2/3] Publishing Promar.Cloud.Api (${CONFIGURATION})..."
rm -rf "${OUTPUT_DIR}"
mkdir -p "${OUTPUT_DIR}"

PUBLISH_ARGS=(
  publish "${CLOUD_API_CSPROJ}"
  -c "${CONFIGURATION}"
  -o "${OUTPUT_DIR}"
)

if [[ -n "${RUNTIME}" ]]; then
  PUBLISH_ARGS+=(-r "${RUNTIME}" --self-contained "${SELF_CONTAINED}")
fi

if [[ "${NO_RESTORE}" == "true" ]]; then
  PUBLISH_ARGS+=(--no-restore)
fi

dotnet "${PUBLISH_ARGS[@]}"

echo "==> [3/3] Embedding Promar.BackOffice dist/ into ${OUTPUT_DIR}/wwwroot..."
rm -rf "${OUTPUT_DIR}/wwwroot"
mkdir -p "${OUTPUT_DIR}/wwwroot"
cp -a "${BACKOFFICE_DIR}/dist/." "${OUTPUT_DIR}/wwwroot/"

if [[ ! -f "${OUTPUT_DIR}/wwwroot/index.html" ]]; then
  echo "Error: Embedded wwwroot/index.html is missing." >&2
  exit 1
fi

GIT_SHA="unknown"
if command -v git >/dev/null 2>&1 && git -C "${PROJECT_ROOT}" rev-parse --short HEAD >/dev/null 2>&1; then
  GIT_SHA="$(git -C "${PROJECT_ROOT}" rev-parse --short HEAD)"
fi

cat > "${OUTPUT_DIR}/RELEASE-INFO.txt" <<EOF
Component: Promar.Cloud.Api + Promar.BackOffice
Configuration: ${CONFIGURATION}
Runtime: ${RUNTIME:-framework-dependent}
SelfContained: ${SELF_CONTAINED}
Commit: ${GIT_SHA}
BuiltAtUtc: $(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

echo "==> Done. Linux cloud package ready at: ${OUTPUT_DIR}"
