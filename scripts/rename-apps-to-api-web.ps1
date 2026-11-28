# Run from repo root when no dev server / IDE lock is holding the folders.
# Renames apps\backend -> apps\api and apps\frontend -> apps\web
# Git Bash: use ./scripts/rename-apps-to-api-web.sh instead of this file.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$backend = Join-Path $root "apps\backend"
$frontend = Join-Path $root "apps\frontend"
$api = Join-Path $root "apps\api"
$web = Join-Path $root "apps\web"

function Rename-AppDir {
  param(
    [string]$From,
    [string]$To,
    [string]$Label
  )
  if (Test-Path $To) {
    Write-Host "apps\$([IO.Path]::GetFileName($To)) already exists — skipping $Label."
    return
  }
  if (-not (Test-Path $From)) {
    Write-Host "apps\$([IO.Path]::GetFileName($From)) not found — skipping $Label."
    return
  }
  $git = Get-Command git -ErrorAction SilentlyContinue
  if ($git) {
    Push-Location $root
    try {
      & git mv $From $To
    } finally {
      Pop-Location
    }
  } else {
    Rename-Item -Path $From -NewName ([IO.Path]::GetFileName($To))
  }
  Write-Host "Renamed apps\$([IO.Path]::GetFileName($From)) -> apps\$([IO.Path]::GetFileName($To))"
}

Rename-AppDir $backend $api "backend rename"
Rename-AppDir $frontend $web "frontend rename"

Write-Host "Done. Run: pnpm install"