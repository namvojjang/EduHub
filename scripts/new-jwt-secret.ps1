# scripts/new-jwt-secret.ps1 — EDUHUB_JWT_SECRET용 무작위 값을 만들어 콘솔에 출력만 한다.
# 이 값은 C:\eduhub-staging\backend\current\.env의 EDUHUB_JWT_SECRET에 사람이 직접 붙여넣는다
# (GitHub Secrets가 아니다 — 설계명세 4-0·4-3).
# 이 스크립트는 값을 어디에도 저장하지 않는다(파일 쓰기, 로그 남기기 없음).
# 사용: .\scripts\new-jwt-secret.ps1   (Windows PowerShell 5.1 이상)
$ErrorActionPreference = 'Stop'

# 48바이트 무작위 값 (NFR-03의 32바이트 이상 기준보다 여유 있게)
$bytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $rng.GetBytes($bytes)
} finally {
    $rng.Dispose()
}

[Convert]::ToBase64String($bytes)
