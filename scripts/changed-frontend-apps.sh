#!/usr/bin/env bash
# scripts/changed-frontend-apps.sh — 이전 배포 커밋 대비 바뀐 frontend/apps/<앱> 디렉터리 이름만 출력한다.
# GitHub Actions의 ubuntu 러너(deploy-frontend.yml)에서 실행된다.
# 사용: ./scripts/changed-frontend-apps.sh [이전_배포_SHA]
# 이전 배포 SHA를 인자로 받지 않으면 최초 배포로 보고 세 앱 전체를 바뀐 것으로 간주한다.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
APPS=(shell course-mfe enrollment-mfe)

PREV_SHA="${1:-}"

if [ -z "$PREV_SHA" ]; then
    # 이전 배포 SHA를 알 수 없음 = 최초 배포. 전체를 바뀐 것으로 간주.
    for app in "${APPS[@]}"; do
        echo "$app"
    done
    exit 0
fi

CHANGED_PATHS="$(git -C "$REPO_ROOT" diff --name-only "$PREV_SHA" HEAD -- frontend/apps)"

for app in "${APPS[@]}"; do
    if echo "$CHANGED_PATHS" | grep -q "^frontend/apps/$app/"; then
        echo "$app"
    fi
done
