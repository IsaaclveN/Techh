& "$PSScriptRoot\sync-env.ps1"
Set-Location (Join-Path $PSScriptRoot '..\mobile')
npx expo start -c
