$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

Write-Host "=== OneTutor Local Environment Check ===" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js 20+ is required. Install Node.js from https://nodejs.org/"
}

# 1. Ensure backend/.env exists
$backendEnv = Join-Path $backendDir ".env"
$backendEnvExample = Join-Path $backendDir ".env.example"
if (-not (Test-Path $backendEnv)) {
    Copy-Item $backendEnvExample $backendEnv
    Write-Host "[Setup] Created backend/.env from .env.example (edit GEMINI_API_KEY anytime for live Gemini responses)." -ForegroundColor Yellow
}

# 2. Install dependencies if missing
if (-not (Test-Path (Join-Path $backendDir "node_modules"))) {
    Write-Host "[Setup] Installing backend dependencies..." -ForegroundColor Cyan
    Push-Location $backendDir
    npm.cmd install
    Pop-Location
}

if (-not (Test-Path (Join-Path $frontendDir "node_modules"))) {
    Write-Host "[Setup] Installing frontend dependencies..." -ForegroundColor Cyan
    Push-Location $frontendDir
    npm.cmd install
    Pop-Location
}

# 3. Ensure Prisma Client is generated
if (-not (Test-Path (Join-Path $backendDir "node_modules\.prisma\client"))) {
    Write-Host "[Setup] Generating Prisma Client..." -ForegroundColor Cyan
    Push-Location $backendDir
    npx.cmd prisma generate
    Pop-Location
}

# 4. Bootstrap Embedded PostgreSQL if first run
$pgVersionFile = Join-Path $backendDir ".pgdata\PG_VERSION"
if (-not (Test-Path $pgVersionFile)) {
    Write-Host "[Setup] First run detected — initializing PostgreSQL, applying migrations, and seeding demo data..." -ForegroundColor Cyan
    Push-Location $backendDir
    npx.cmd tsx scripts/bootstrap-db.ts
    Pop-Location
}

# 5. Start services
Write-Host "[1/3] Starting Embedded PostgreSQL (127.0.0.1:5432)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run dev:db" -WorkingDirectory $backendDir

Write-Host "Waiting for PostgreSQL port 5432..." -ForegroundColor DarkGray
for ($i = 0; $i -lt 20; $i++) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $client.Connect("127.0.0.1", 5432)
        $client.Close()
        break
    } catch {
        Start-Sleep -Milliseconds 500
    }
}

Write-Host "[2/3] Starting Backend API (http://localhost:5000)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -WorkingDirectory $backendDir

Write-Host "[3/3] Starting Frontend Vite App (http://localhost:5173)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run dev" -WorkingDirectory $frontendDir

Write-Host ""
Write-Host "OneTutor is running!" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:5173"
Write-Host "  Backend:  http://localhost:5000/api/health"
Write-Host "  Demo Student: student@onetutor.edu / Student@123"
Write-Host "  Demo Admin:   admin@onetutor.edu / Admin@123"
