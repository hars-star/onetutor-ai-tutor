$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting Embedded PostgreSQL (port 5432)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run dev:db" -WorkingDirectory (Join-Path $root "backend")

Start-Sleep -Seconds 4

Write-Host "Starting Backend API (http://localhost:5000)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -WorkingDirectory (Join-Path $root "backend")

Write-Host "Starting Frontend (http://localhost:5173)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -WorkingDirectory (Join-Path $root "frontend")

Write-Host ""
Write-Host "OneTutor is starting up!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:5173"
Write-Host "Backend:  http://localhost:5000/api/health"
