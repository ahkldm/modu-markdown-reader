param(
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$distDir = Join-Path $repoRoot 'dist'
$viewerPath = Join-Path $distDir 'viewer.html'
$pkg = Get-Content -LiteralPath (Join-Path $repoRoot 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$version = [string]$pkg.version
if (-not $version) { throw 'package.json 缺少 version 字段' }

if (-not $SkipBuild) {
  & node (Join-Path $repoRoot 'build\build.js') $viewerPath
  if ($LASTEXITCODE -ne 0) { throw "构建失败（exit $LASTEXITCODE）" }
}
if (-not (Test-Path -LiteralPath $viewerPath -PathType Leaf)) { throw '缺少 dist/viewer.html，请先运行构建' }

$stageRoot = Join-Path $env:TEMP ('yinli-release-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
$stageDir = Join-Path $stageRoot 'yinli-markdown-reader'
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null

try {
  $runtimeFiles = @('mdview.ps1', 'register.ps1', 'uninstall.ps1', 'markdown-viewer.ico', '使用说明.md', '注册.cmd', '卸载注册.cmd')
  foreach ($f in $runtimeFiles) {
    $src = Join-Path $repoRoot "windows\$f"
    if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { throw "缺少 windows\$f" }
    Copy-Item -LiteralPath $src -Destination (Join-Path $stageDir $f) -Force
  }
  Copy-Item -LiteralPath $viewerPath -Destination (Join-Path $stageDir 'viewer.html') -Force

  $zipName = "yinli-markdown-reader-windows-v$version.zip"
  $zipPath = Join-Path $distDir $zipName
  New-Item -ItemType Directory -Force -Path $distDir | Out-Null
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  Compress-Archive -LiteralPath $stageDir -DestinationPath $zipPath -CompressionLevel Optimal

  $sumsPath = Join-Path $distDir 'SHA256SUMS.txt'
  $viewerHash = (Get-FileHash -LiteralPath $viewerPath -Algorithm SHA256).Hash.ToLower()
  $zipHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLower()
  $lines = @(
    "$viewerHash  viewer.html",
    "$zipHash  $zipName"
  )
  [System.IO.File]::WriteAllLines($sumsPath, $lines, (New-Object System.Text.UTF8Encoding($false)))

  Write-Output "packaged: $zipPath"
  Write-Output "checksums: $sumsPath"
  $lines | ForEach-Object { Write-Output $_ }
} finally {
  if (Test-Path -LiteralPath $stageRoot) { Remove-Item -LiteralPath $stageRoot -Recurse -Force -ErrorAction SilentlyContinue }
}