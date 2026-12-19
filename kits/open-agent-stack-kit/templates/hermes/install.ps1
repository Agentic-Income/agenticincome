# Inspect-first installer for Hermes Agent on native Windows (control 1).
# .\install.ps1          downloads and prints the SHA-256
# .\install.ps1 -Run     runs the file you read; set $env:EXPECTED_SHA256 to pin it
param([switch]$Run)
$ErrorActionPreference = 'Stop'
$Url = 'https://hermes-agent.nousresearch.com/install.ps1'
$File = 'hermes-install.ps1'
if (-not $Run) {
  Invoke-WebRequest -Uri $Url -OutFile $File -UseBasicParsing
  $h = (Get-FileHash $File -Algorithm SHA256).Hash.ToLower()
  Write-Host "Downloaded $Url -> $File"
  Write-Host "SHA-256: $h"
  Write-Host "Read it now:  notepad $File"
  Write-Host "Then run:     `$env:EXPECTED_SHA256='$h'; .\install.ps1 -Run"
  exit 0
}
if (-not (Test-Path $File)) { throw "No $File yet. Run .\install.ps1 first and read the file." }
$actual = (Get-FileHash $File -Algorithm SHA256).Hash.ToLower()
if ($env:EXPECTED_SHA256 -and $actual -ne $env:EXPECTED_SHA256.ToLower()) { throw "Refusing to run: $File changed since you read it." }
& powershell -ExecutionPolicy Bypass -File $File
