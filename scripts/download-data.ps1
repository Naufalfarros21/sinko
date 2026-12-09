$ErrorActionPreference = "Stop"
$baseUrl = "https://cdn.jsdelivr.net/gh/evanclan/OpenJLPT@main/data/json"
$rootDir = Join-Path $PSScriptRoot "..\src\data"

$categories = @("vocab", "kanji", "grammar")
$levels = @("n5", "n4", "n3")

foreach ($cat in $categories) {
  $targetDir = Join-Path $rootDir $cat
  if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
  }
  foreach ($lvl in $levels) {
    $url = "$baseUrl/$cat/$lvl.json"
    $dest = Join-Path $targetDir "$lvl.json"
    Write-Host "Downloading $cat/$lvl.json ..."
    Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
  }
}
Write-Host "All 9 OpenJLPT data files downloaded successfully."
