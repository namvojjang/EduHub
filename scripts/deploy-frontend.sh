#!/usr/bin/env bash
# scripts/deploy-frontend.sh — deploy-frontend.ps1과 같은 동작 (macOS·Linux)
# 롤백은 한 단계만 가능하다(.prev 하나만 보관하므로 연속 롤백 불가).
# 사용: deploy-frontend.sh <shell|course-mfe|enrollment-mfe> [빌드 폴더] [--rollback]   (WEB_ROOT 기본: 프로젝트 루트의 run/web)
set -euo pipefail
APP="${1:?앱 이름}"; SRC="${2:-}"; ROLLBACK=false
[[ "${2:-}" == "--rollback" || "${3:-}" == "--rollback" ]] && ROLLBACK=true && [[ "$SRC" == "--rollback" ]] && SRC=""
ROOT="${WEB_ROOT:-$(cd "$(dirname "$0")/.." && pwd)/run/web}"
case "$APP" in
  shell) TARGET=shell; ENTRY=index.html ;;
  course-mfe) TARGET=mfe/course; ENTRY=remoteEntry.js ;;
  enrollment-mfe) TARGET=mfe/enrollment; ENTRY=remoteEntry.js ;;
  *) echo "알 수 없는 앱: $APP" >&2; exit 1 ;;
esac
DEST="$ROOT/$TARGET"; PREV="$DEST.prev"; NEW="$DEST.new"
if $ROLLBACK; then
  [[ -d "$PREV" ]] || { echo "되돌릴 이전 버전이 없습니다: $PREV" >&2; exit 1; }
  rm -rf "$DEST.broken"; [[ -d "$DEST" ]] && mv "$DEST" "$DEST.broken"
  mv "$PREV" "$DEST" || { [[ -d "$DEST.broken" ]] && mv "$DEST.broken" "$DEST"; exit 1; }
  echo "롤백 완료: $APP ← 이전 버전 ($DEST). 문제가 된 버전은 $DEST.broken"; exit 0
fi
SRC="${SRC:-$(dirname "$0")/../frontend/apps/$APP/dist}"
[[ -f "$SRC/$ENTRY" ]] || { echo "빌드 결과가 없습니다: $SRC/$ENTRY (npm run build:deploy 먼저)" >&2; exit 1; }
rm -rf "$NEW"; mkdir -p "$(dirname "$DEST")"; cp -r "$SRC" "$NEW"
rm -rf "$PREV"; [[ -d "$DEST" ]] && mv "$DEST" "$PREV"
mv "$NEW" "$DEST" || { [[ -d "$PREV" ]] && mv "$PREV" "$DEST"; exit 1; }
echo "배포 완료: $APP → $DEST"
