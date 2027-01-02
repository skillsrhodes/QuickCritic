# Turns scheduled Instagram posting on or off for this Windows account.
param([Parameter(Mandatory)][ValidateSet('on', 'off')][string]$State)
$ErrorActionPreference = 'Stop'
$name = 'QuickCritic Reels'

if ($State -eq 'off') {
  Unregister-ScheduledTask -TaskName $name -Confirm:$false
  Write-Output 'Scheduled posting is off.'
  exit
}

$root = Split-Path $PSScriptRoot -Parent
$node = (Get-Command node.exe).Source
Push-Location $root
try { & $node node_modules/tsx/dist/cli.mjs scripts/reel-schedule.ts --check } finally { Pop-Location }
if ($LASTEXITCODE -ne 0) { throw 'Fix the problems above first. Scheduled posting was not turned on.' }

$action = New-ScheduledTaskAction -Execute 'conhost.exe' -WorkingDirectory $root `
  -Argument "--headless `"$node`" node_modules/tsx/dist/cli.mjs scripts/reel-schedule.ts"
$trigger = New-ScheduledTaskTrigger -Daily -At '09:00'
$trigger.Repetition = (New-ScheduledTaskTrigger -Once -At '09:00' `
  -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Hours 12)).Repetition
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -WakeToRun -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 15)
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Output 'Scheduled posting is on.'
