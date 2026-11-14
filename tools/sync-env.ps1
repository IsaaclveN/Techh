$ErrorActionPreference = 'SilentlyContinue'

$ip = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
        $_.InterfaceAlias -notmatch 'Loopback|vEthernet|VMware|VirtualBox' -and
        ($_.IPAddress -match '^192\.168\.' -or
         $_.IPAddress -match '^10\.' -or
         $_.IPAddress -match '^172\.(1[6-9]|2[0-9]|3[0-1])\.')
    } |
    Sort-Object InterfaceIndex |
    Select-Object -First 1 -ExpandProperty IPAddress

if (-not $ip) {
    $ip = '127.0.0.1'
}

$envPath = Join-Path $PSScriptRoot '..\mobile\.env'
Set-Content -Path $envPath -Value "EXPO_PUBLIC_API_URL=http://${ip}:8000/api"
Write-Host "Using API URL: http://${ip}:8000/api"
