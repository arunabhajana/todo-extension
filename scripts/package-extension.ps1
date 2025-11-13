Param(
  [string]$OutDir = "release"
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSCommandPath
$proj = Join-Path $root '..'
Set-Location $proj

# Ensure build is up to date
if (Test-Path package.json) {
  Write-Host "Building popup..."
  npm run build | Out-Host
}

# Prepare staging
if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
New-Item -ItemType Directory -Path $OutDir | Out-Null

# Read version from manifest
$manifestPath = Join-Path $proj 'manifest.json'
$version = (Get-Content $manifestPath -Raw | ConvertFrom-Json).version
if (-not $version) { throw "Could not read version from manifest.json" }

# Copy required files
Copy-Item manifest.json $OutDir
Copy-Item background.js $OutDir
Copy-Item dist -Destination (Join-Path $OutDir 'dist') -Recurse

# Copy only PNG icons
New-Item -ItemType Directory -Path (Join-Path $OutDir 'icons') | Out-Null
Get-ChildItem icons -Filter *.png | ForEach-Object { Copy-Item $_.FullName (Join-Path $OutDir 'icons') }

# Warn if icons are missing
$required = @('icon16.png','icon32.png','icon48.png','icon128.png')
$missing = @()
foreach ($f in $required) { if (-not (Test-Path (Join-Path $OutDir ("icons/"+$f)))) { $missing += $f } }
if ($missing.Count -gt 0) { Write-Warning ("Missing icons: " + ($missing -join ', ')) }

# Create zip
$zip = "to-do-extension-v$version.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $OutDir '*') -DestinationPath $zip -Force
Write-Host "Created $zip"
