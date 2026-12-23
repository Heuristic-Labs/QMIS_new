<#
.SYNOPSIS
  Sync QMIS_new monorepo into Heuristic-Labs/QMIS_frontend and QMIS_backend deploy mirrors.

.DESCRIPTION
  Day-to-day source of truth remains this monorepo. Run from the monorepo root after
  committing the release you want DevOps to deploy.

  Sibling clone folders (default):
    ../QMIS_frontend
    ../QMIS_backend

.PARAMETER Push
  When set, commits and pushes each mirror to origin/main.

.PARAMETER Message
  Commit message used on the mirrors (default includes monorepo HEAD short SHA).
#>
[CmdletBinding()]
param(
    [switch]$Push,
    [string]$Message = ""
)

$ErrorActionPreference = "Stop"
$MonoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$FeRoot = Join-Path (Split-Path $MonoRoot -Parent) "QMIS_frontend"
$BeRoot = Join-Path (Split-Path $MonoRoot -Parent) "QMIS_backend"

function Ensure-GitRepo([string]$Path, [string]$RemoteUrl) {
    if (-not (Test-Path (Join-Path $Path ".git"))) {
        New-Item -ItemType Directory -Force -Path $Path | Out-Null
        git -C $Path init -b main
        git -C $Path remote add origin $RemoteUrl
    }
}

function Sync-Frontend {
    param([string]$Dest)
    Ensure-GitRepo $Dest "https://github.com/Heuristic-Labs/QMIS_frontend.git"

    # Preserve deploy-only files that live only on the mirror (not copied from monorepo).
    $preserve = @("Dockerfile", ".dockerignore", "nginx.conf", ".github")
    $tmpPreserve = Join-Path $env:TEMP ("qmis-fe-preserve-" + [guid]::NewGuid().ToString("n"))
    New-Item -ItemType Directory -Force -Path $tmpPreserve | Out-Null
    foreach ($item in $preserve) {
        $p = Join-Path $Dest $item
        if (Test-Path $p) {
            Copy-Item -Path $p -Destination (Join-Path $tmpPreserve $item) -Recurse -Force
        }
    }

    Get-ChildItem -Force $Dest | Where-Object { $_.Name -ne ".git" } | Remove-Item -Recurse -Force

    $items = @(
        "package.json", "package-lock.json", "vite.config.js", "index.html",
        "eslint.config.js", "vercel.json", ".env.example", ".gitignore", "LICENSE",
        "public", "src"
    )
    foreach ($item in $items) {
        $src = Join-Path $MonoRoot $item
        if (Test-Path $src) {
            Copy-Item -Path $src -Destination (Join-Path $Dest $item) -Recurse -Force
        }
    }

    foreach ($item in $preserve) {
        $p = Join-Path $tmpPreserve $item
        if (Test-Path $p) {
            Copy-Item -Path $p -Destination (Join-Path $Dest $item) -Recurse -Force
        }
    }
    Remove-Item -Recurse -Force $tmpPreserve

    $readme = @"
# QMIS ERP — Frontend (deploy mirror)

React / Vite web app for Queen Mira International School ERP.

**Source of truth:** [Heuristic-Labs/QMIS_new](https://github.com/Heuristic-Labs/QMIS_new) (monorepo).
This repository is a **deploy mirror** for DevOps. Day-to-day development stays in ``QMIS_new``.

## Production build

``````bash
npm ci
npm run build
``````

Set ``VITE_API_BASE_URL`` to the deployed API (``QMIS_backend``) host.

Synced from monorepo commit: $(git -C $MonoRoot rev-parse --short HEAD)
"@
    Set-Content -Path (Join-Path $Dest "README.md") -Value $readme -Encoding utf8
}

function Sync-Backend {
    param([string]$Dest)
    Ensure-GitRepo $Dest "https://github.com/Heuristic-Labs/QMIS_backend.git"

    $srcBackend = Join-Path $MonoRoot "backend"
    # Preserve deploy-only files that live only on the mirror (not in monorepo).
    $preserve = @("Dockerfile", ".dockerignore", ".github")
    $tmpPreserve = Join-Path $env:TEMP ("qmis-be-preserve-" + [guid]::NewGuid().ToString("n"))
    New-Item -ItemType Directory -Force -Path $tmpPreserve | Out-Null
    foreach ($item in $preserve) {
        $p = Join-Path $Dest $item
        if (Test-Path $p) {
            Copy-Item -Path $p -Destination (Join-Path $tmpPreserve $item) -Recurse -Force
        }
    }

    Get-ChildItem -Force $Dest | Where-Object { $_.Name -ne ".git" } | Remove-Item -Recurse -Force

    robocopy $srcBackend $Dest /E `
        /XD .venv __pycache__ .pytest_cache uploads local `
        /XF *.db .env .env.* _tmp_* *.dump *.xlsx cred.txt `
        /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy backend failed: $LASTEXITCODE" }

    # robocopy /XF .env.* also skips .env.example, so restore the placeholder template.
    Copy-Item -Path (Join-Path $srcBackend ".env.example") -Destination (Join-Path $Dest ".env.example") -Force

    # Drop any env/credential artifacts that may have slipped through robocopy XF quirks.
    Get-ChildItem -Force $Dest -File | Where-Object {
        $_.Name -like ".env*" -and $_.Name -ne ".env.example"
    } | Remove-Item -Force
    Get-ChildItem -Force (Join-Path $Dest "scripts") -File -ErrorAction SilentlyContinue | Where-Object {
        $_.Name -like "_verify_client*" -or $_.Name -like "_audit_extras*" -or $_.Name -like "_list_aws*" -or $_.Name -like "_post_purge*" -or $_.Name -like "_tmp_*"
    } | Remove-Item -Force

    foreach ($item in $preserve) {
        $p = Join-Path $tmpPreserve $item
        if (Test-Path $p) {
            Copy-Item -Path $p -Destination (Join-Path $Dest $item) -Recurse -Force
        }
    }
    Remove-Item -Recurse -Force $tmpPreserve

    $gi = @"
.env
.env.*
!.env.example
.venv
__pycache__/
.pytest_cache/
*.db
.env.staging
uploads/
local/
**/cred.txt
"@
    Set-Content -Path (Join-Path $Dest ".gitignore") -Value $gi -Encoding utf8
    New-Item -ItemType Directory -Force -Path (Join-Path $Dest "uploads") | Out-Null
    Set-Content -Path (Join-Path $Dest "uploads\.gitkeep") -Value "" -Encoding utf8

    # Ensure standalone note is present at top of README
    $readmePath = Join-Path $Dest "README.md"
    if (Test-Path $readmePath) {
        $text = Get-Content $readmePath -Raw
        if ($text -notmatch "deploy mirror") {
            $banner = @"
# QMIS ERP — Backend (FastAPI)

**Source of truth:** [Heuristic-Labs/QMIS_new](https://github.com/Heuristic-Labs/QMIS_new) (monorepo ``backend/``).
This repository is a **deploy mirror**. This repo root *is* the API — do not ``cd backend``.

Synced from monorepo commit: $(git -C $MonoRoot rev-parse --short HEAD)

"@
            # Keep rest of file after first heading if possible
            Set-Content -Path $readmePath -Value ($banner + $text) -Encoding utf8
        }
    }
}

function Commit-And-Push([string]$Path, [string]$Msg) {
    git -C $Path add -A
    $status = git -C $Path status --porcelain
    if (-not $status) {
        Write-Host "[$Path] no changes"
        return
    }
    git -C $Path -c user.email="dev@heuristiclabs.local" -c user.name="QMIS Deploy Mirror" commit -m $Msg
    git -C $Path push -u origin HEAD:main
}

$sha = git -C $MonoRoot rev-parse --short HEAD
if (-not $Message) {
    $Message = "Sync deploy mirror from QMIS_new@$sha"
}

Write-Host "Monorepo: $MonoRoot ($sha)"
Write-Host "Frontend mirror: $FeRoot"
Write-Host "Backend mirror:  $BeRoot"

Sync-Frontend -Dest $FeRoot
Sync-Backend -Dest $BeRoot

if ($Push) {
    Commit-And-Push -Path $FeRoot -Msg $Message
    Commit-And-Push -Path $BeRoot -Msg $Message
    Write-Host "Mirrors pushed."
} else {
    Write-Host "Sync complete (no push). Re-run with -Push to commit and push."
}
