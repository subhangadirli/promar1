#!/usr/bin/env bash
set -euo pipefail

# Cross-platform Windows POS release packager (runs on Linux/macOS with .NET 10 SDK).
# Produces a single directory (and optional .zip) containing:
#   - service/            (Promar.Pos.Service)
#   - pos-app/            (Promar.Pos.Wpf)
#   - backoffice-desktop/ (Promar.BackOffice.Desktop)
#   - scripts/            (install-pos.ps1, backup-pos-sqlite.ps1, verify-pos-terminal.ps1, uninstall-pos.ps1, examples)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

OUTPUT_DIR="${PROJECT_ROOT}/artifacts/publish/pos-windows"
CONFIGURATION="Release"
RUNTIME="win-x64"
SELF_CONTAINED="false"
NO_RESTORE="false"
CREATE_ZIP="false"

usage() {
  cat <<'EOF'
Usage: publish-windows.sh [options]

Publishes Promar.Pos.Service, Promar.Pos.Wpf, and Promar.BackOffice.Desktop into a
single Windows POS terminal release bundle.

Options:
  -o, --output <dir>       Output directory (default: 01-PROMAR-Layihe/artifacts/publish/pos-windows)
  -c, --configuration <c>  Build configuration (default: Release)
  -r, --runtime <rid>      Target Windows RID (default: win-x64)
      --self-contained     Bundle .NET 10 runtime inside binaries (larger, no runtime install required)
      --no-restore         Pass --no-restore to dotnet publish (offline build)
      --zip                Also create <output>.zip archive
  -h, --help               Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -o|--output) OUTPUT_DIR="$2"; shift 2 ;;
    -c|--configuration) CONFIGURATION="$2"; shift 2 ;;
    -r|--runtime) RUNTIME="$2"; shift 2 ;;
    --self-contained) SELF_CONTAINED="true"; shift ;;
    --no-restore) NO_RESTORE="true"; shift ;;
    --zip) CREATE_ZIP="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

rm -rf "${OUTPUT_DIR}"
mkdir -p "${OUTPUT_DIR}/service" "${OUTPUT_DIR}/pos-app" "${OUTPUT_DIR}/backoffice-desktop" "${OUTPUT_DIR}/scripts"

COMMON_ARGS=(
  -c "${CONFIGURATION}"
  -r "${RUNTIME}"
  --self-contained "${SELF_CONTAINED}"
  -p:EnableWindowsTargeting=true
)
if [[ "${NO_RESTORE}" == "true" ]]; then
  COMMON_ARGS+=(--no-restore)
fi

echo "==> [1/4] Publishing Promar.Pos.Service (${RUNTIME}, self-contained=${SELF_CONTAINED})..."
dotnet publish "${PROJECT_ROOT}/src/Promar.Pos.Service/Promar.Pos.Service.csproj" \
  "${COMMON_ARGS[@]}" -o "${OUTPUT_DIR}/service"

echo "==> [2/4] Publishing Promar.Pos.Wpf (${RUNTIME})..."
dotnet publish "${PROJECT_ROOT}/src/Promar.Pos.Wpf/Promar.Pos.Wpf.csproj" \
  "${COMMON_ARGS[@]}" -o "${OUTPUT_DIR}/pos-app"

echo "==> [3/4] Publishing Promar.BackOffice.Desktop (${RUNTIME})..."
dotnet publish "${PROJECT_ROOT}/src/Promar.BackOffice.Desktop/Promar.BackOffice.Desktop.csproj" \
  "${COMMON_ARGS[@]}" -o "${OUTPUT_DIR}/backoffice-desktop"

echo "==> [4/4] Copying installer scripts and config templates..."
cp "${SCRIPT_DIR}/install-pos.ps1" \
   "${SCRIPT_DIR}/uninstall-pos.ps1" \
   "${SCRIPT_DIR}/backup-pos-sqlite.ps1" \
   "${SCRIPT_DIR}/verify-pos-terminal.ps1" \
   "${SCRIPT_DIR}/pos-service.example.json" \
   "${SCRIPT_DIR}/client-config.example.json" \
   "${SCRIPT_DIR}/README.md" \
   "${OUTPUT_DIR}/scripts/"

GIT_SHA="unknown"
if command -v git >/dev/null 2>&1 && git -C "${PROJECT_ROOT}" rev-parse --short HEAD >/dev/null 2>&1; then
  GIT_SHA="$(git -C "${PROJECT_ROOT}" rev-parse --short HEAD)"
fi

cat > "${OUTPUT_DIR}/RELEASE-INFO.txt" <<EOF
Component: PROMAR Windows POS Release Bundle (Pos.Service + Pos.Wpf + BackOffice.Desktop)
Configuration: ${CONFIGURATION}
Runtime: ${RUNTIME}
SelfContained: ${SELF_CONTAINED}
Commit: ${GIT_SHA}
BuiltAtUtc: $(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

if [[ "${CREATE_ZIP}" == "true" ]]; then
  ZIP_PATH="${OUTPUT_DIR}.zip"
  rm -f "${ZIP_PATH}"
  if command -v zip >/dev/null 2>&1; then
    (cd "$(dirname "${OUTPUT_DIR}")" && zip -rq "${ZIP_PATH}" "$(basename "${OUTPUT_DIR}")")
    echo "==> Archive created: ${ZIP_PATH}"
  else
    echo "Warning: 'zip' binary not found; skipped zip archive creation." >&2
  fi
fi

echo "==> Done. Windows POS release bundle ready at: ${OUTPUT_DIR}"
