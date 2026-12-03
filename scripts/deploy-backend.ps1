# scripts/deploy-backend.ps1 — 백엔드 jar를 스테이징(releases\)에 배포하거나 이전 버전으로 롤백한다.
# 작업 스케줄러 작업(eduhub-backend-staging) 중지 -> 포트 8081이 풀릴 때까지 대기 -> 복사/교체
# -> current.txt/previous.txt 갱신 -> 작업 재시작 -> health check(최대 40회, 3초 간격)
# -> 실패 시 1회만 자동 롤백 -> 오래된 release 정리 -> deploy-history.log에 기록.
# 모든 산출물은 저장소 클론 밖의 고정 경로 C:\eduhub-staging\backend\ 아래에 둔다(설계명세 4-0).
# 사용:
#   .\scripts\deploy-backend.ps1 -JarPath <jar 경로> -CommitSha <sha12>
#   .\scripts\deploy-backend.ps1 -Rollback [-Version <sha12>]
param(
    [string]$JarPath,
    [string]$CommitSha,
    [switch]$Rollback,
    [string]$Version
)
$ErrorActionPreference = 'Stop'

if (-not $JarPath -and -not $Rollback) { throw "-JarPath 또는 -Rollback 중 하나는 반드시 지정해야 합니다." }
if ($JarPath -and $Rollback) { throw "-JarPath와 -Rollback은 동시에 쓸 수 없습니다." }
if ($JarPath -and -not $CommitSha) { throw "-JarPath를 쓸 때는 -CommitSha도 함께 지정해야 합니다." }

$taskName = 'eduhub-backend-staging'
$backendRoot = 'C:\eduhub-staging\backend'
$releasesDir = Join-Path $backendRoot 'releases'
$currentFile = Join-Path $backendRoot 'current.txt'
$previousFile = Join-Path $backendRoot 'previous.txt'
$logFile = Join-Path $backendRoot 'deploy-history.log'
$currentDir = Join-Path $backendRoot 'current'
$healthUrl = 'http://localhost:8081/api/health'
$port = 8081
$maxReleasesToKeep = 5

New-Item -ItemType Directory -Force -Path $releasesDir | Out-Null
New-Item -ItemType Directory -Force -Path $currentDir | Out-Null

function Write-Log([string]$message) {
    $line = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $message
    Write-Host $line
    Add-Content -LiteralPath $logFile -Value $line
}

function Stop-BackendTask {
    $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if ($task) {
        Write-Log "작업 스케줄러 작업 '$taskName' 중지"
        Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    } else {
        Write-Log "경고: 작업 스케줄러 작업 '$taskName'이 없어 중지 단계를 건너뜁니다(아직 register-backend-task.ps1을 실행하지 않았을 수 있습니다)."
    }
}

function Start-BackendTask {
    $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if ($task) {
        Write-Log "작업 스케줄러 작업 '$taskName' 시작"
        Start-ScheduledTask -TaskName $taskName
    } else {
        Write-Log "경고: 작업 스케줄러 작업 '$taskName'이 없어 시작 단계를 건너뜁니다."
    }
}

function Wait-PortFree {
    # 작업 스케줄러 중지 직후에도 프로세스 종료·파일 잠금 해제까지 시간이 걸릴 수 있어
    # 포트가 실제로 풀릴 때까지 대기한 뒤에만 jar 교체를 진행한다(2초 간격 최대 15회).
    for ($i = 1; $i -le 15; $i++) {
        $inUse = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if (-not $inUse) {
            Write-Log "포트 $port 확인: 사용 중 아님 ($i/15)"
            return $true
        }
        Write-Log "포트 $port 아직 사용 중, 대기 ($i/15)"
        Start-Sleep -Seconds 2
    }
    return $false
}

function Set-CurrentRelease([string]$version) {
    $srcJar = Join-Path (Join-Path $releasesDir $version) 'eduhub.jar'
    if (-not (Test-Path -LiteralPath $srcJar)) {
        throw "릴리스를 찾을 수 없습니다: $srcJar"
    }
    Copy-Item -LiteralPath $srcJar -Destination (Join-Path $currentDir 'eduhub.jar') -Force
    Write-Log "backend\current\eduhub.jar -> $version 로 교체"
}

function Update-VersionFiles([string]$newVersion) {
    $prevVersion = if (Test-Path -LiteralPath $currentFile) { (Get-Content -LiteralPath $currentFile -Raw).Trim() } else { $null }
    if ($prevVersion -and $prevVersion -ne $newVersion) {
        # 같은 버전을 재배포하는 경우 previous.txt를 덮어쓰지 않는다(롤백 대상이 사라지는 것 방지, W7).
        Set-Content -LiteralPath $previousFile -Value $prevVersion -NoNewline
        Write-Log "previous.txt <- $prevVersion"
    }
    Set-Content -LiteralPath $currentFile -Value $newVersion -NoNewline
    Write-Log "current.txt <- $newVersion"
}

function Test-Health {
    for ($i = 1; $i -le 40; $i++) {
        try {
            $res = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 5
            if ($res.StatusCode -eq 200) {
                Write-Log "health check 성공 ($i/40): $healthUrl -> 200"
                return $true
            }
        } catch {
            Write-Log "health check 실패 ($i/40): $($_.Exception.Message)"
        }
        Start-Sleep -Seconds 3
    }
    return $false
}

function Remove-OldReleases {
    $dirs = Get-ChildItem -LiteralPath $releasesDir -Directory | Sort-Object LastWriteTime -Descending
    if ($dirs.Count -gt $maxReleasesToKeep) {
        $toRemove = $dirs | Select-Object -Skip $maxReleasesToKeep
        foreach ($dir in $toRemove) {
            Write-Log "오래된 릴리스 삭제: $($dir.Name)"
            Remove-Item -LiteralPath $dir.FullName -Recurse -Force
        }
    }
}

function Invoke-Rollback {
    # 실패 시 1회만 자동 롤백. 재귀적으로 더 이전 버전을 시도하지 않는다.
    if (-not (Test-Path -LiteralPath $previousFile)) {
        Write-Log "자동 롤백 실패: previous.txt가 없어 되돌릴 버전이 없습니다."
        return $false
    }
    $prevVersion = (Get-Content -LiteralPath $previousFile -Raw).Trim()
    Write-Log "자동 롤백 시작: $prevVersion 로 되돌립니다."
    Stop-BackendTask
    if (-not (Wait-PortFree)) {
        Write-Log "자동 롤백 실패: 포트 $port 가 풀리지 않아 교체를 중단합니다."
        return $false
    }
    Set-CurrentRelease $prevVersion
    Set-Content -LiteralPath $currentFile -Value $prevVersion -NoNewline
    Write-Log "current.txt <- $prevVersion (롤백)"
    Start-BackendTask
    if (Test-Health) {
        Write-Log "자동 롤백 성공: $prevVersion"
        return $true
    }
    Write-Log "자동 롤백 후에도 health check 실패. 사람의 확인이 필요합니다."
    return $false
}

Write-Log "===== 배포 스크립트 시작 (JarPath=$JarPath, CommitSha=$CommitSha, Rollback=$Rollback, Version=$Version) ====="

if ($Rollback) {
    $targetVersion = if ($Version) { $Version } else {
        if (-not (Test-Path -LiteralPath $previousFile)) { throw "previous.txt가 없어 -Version 없이는 롤백할 수 없습니다." }
        (Get-Content -LiteralPath $previousFile -Raw).Trim()
    }
    Write-Log "수동 롤백 대상 버전: $targetVersion"
    Stop-BackendTask
    if (-not (Wait-PortFree)) { throw "포트 $port 가 풀리지 않아 배포를 중단합니다." }
    Set-CurrentRelease $targetVersion
    Update-VersionFiles $targetVersion
} else {
    if (-not (Test-Path -LiteralPath $JarPath)) { throw "jar 파일을 찾을 수 없습니다: $JarPath" }
    $version = $CommitSha.Substring(0, [Math]::Min(12, $CommitSha.Length))

    Stop-BackendTask
    if (-not (Wait-PortFree)) { throw "포트 $port 가 풀리지 않아 배포를 중단합니다." }

    $newReleaseDir = Join-Path $releasesDir $version
    New-Item -ItemType Directory -Force -Path $newReleaseDir | Out-Null
    Copy-Item -LiteralPath $JarPath -Destination (Join-Path $newReleaseDir 'eduhub.jar') -Force
    Write-Log "새 릴리스 저장 완료: $version"

    Set-CurrentRelease $version
    Update-VersionFiles $version
}

Start-BackendTask

if (Test-Health) {
    Write-Log "배포 성공"
    Remove-OldReleases
    Write-Log "===== 배포 스크립트 종료 (성공) ====="
    exit 0
}

Write-Log "health check 실패. 자동 롤백을 시도합니다."
$rolledBack = Invoke-Rollback
Remove-OldReleases
if ($rolledBack) {
    Write-Log "===== 배포 스크립트 종료 (배포 실패, 롤백 성공) ====="
    Write-Host "배포는 실패했지만 이전 버전으로 자동 롤백되었습니다. 원인을 확인하세요."
    exit 1
} else {
    Write-Log "===== 배포 스크립트 종료 (배포 실패, 롤백도 실패 — 사람 확인 필요) ====="
    Write-Host "배포와 자동 롤백이 모두 실패했습니다. 즉시 사람이 확인해야 합니다."
    exit 1
}
