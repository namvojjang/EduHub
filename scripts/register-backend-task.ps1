# scripts/register-backend-task.ps1 — Windows 작업 스케줄러에 스테이징 백엔드 자동 실행 작업을 등록한다.
#
# 관리자 권한으로 PowerShell을 실행한 뒤, 인자 없이 실행하세요.
# 비밀 값(POSTGRES_*, EDUHUB_JWT_SECRET 등)은 이 스크립트가 다루지 않는다 — 작업의 작업 디렉터리를
# C:\eduhub-staging\backend\current로 고정하면, 그 안의 .env를 Spring Boot(application.yml)가
# 기동 시 자동으로 읽는다(사람이 그 .env 파일을 미리 직접 작성해 둔다는 전제 — 설계명세 4-0).
# Machine 레벨 환경변수는 설정하지 않는다(개발 환경과 섞이는 것을 막기 위함).
#
# 사용:
#   .\scripts\register-backend-task.ps1
#
# 이미 같은 이름(eduhub-backend-staging)의 작업이 있으면 먼저 삭제하고 다시 등록한다(멱등).
# ExecutionTimeLimit을 0(무제한)으로 지정한다 — 기본값(PT72H)이면 상주형 작업이 72시간 뒤 강제 종료된다.
$ErrorActionPreference = 'Stop'

$taskName = 'eduhub-backend-staging'
$workingDir = 'C:\eduhub-staging\backend\current'
$jarPath = Join-Path $workingDir 'eduhub.jar'
$javaExe = (Get-Command java.exe -ErrorAction SilentlyContinue).Source
if (-not $javaExe) { $javaExe = 'java.exe' }

$existing = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "기존 작업 '$taskName'을 삭제하고 다시 등록합니다."
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
}

# cmd.exe를 거치지 않고 java.exe를 직접 실행하도록 등록한다(비밀 값이 cmd 커맨드라인에 노출되지 않음).
$action = New-ScheduledTaskAction `
    -Execute $javaExe `
    -Argument "-Dspring.profiles.active=staging -jar `"$jarPath`"" `
    -WorkingDirectory $workingDir

$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero)
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal | Out-Null

Write-Host "작업 '$taskName' 등록 완료. 작업 디렉터리: $workingDir / 실행 jar: $jarPath"
Write-Host "비밀 값은 $workingDir\.env에서 자동으로 로드됩니다(Machine 환경변수는 설정하지 않음)."
