# Yinli Markdown Reader - Windows launcher
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File mdview.ps1 <path-to-md> [-NoOpen]
# Without arguments: opens the viewer landing page (drag & drop / pick file); with -NoOpen prints its path.
# Layout support:
#   - release zip: viewer.html sits next to this script
#   - source repo: this script lives in windows/, viewer is built to ../dist/viewer.html
param(
  [Parameter(Position = 0)]
  [string]$FilePath = '',
  [switch]$NoOpen
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$template = $null
foreach ($candidate in @(
  (Join-Path $root 'viewer.html'),
  (Join-Path (Split-Path -Parent $root) 'dist\viewer.html')
)) {
  if (Test-Path -LiteralPath $candidate -PathType Leaf) { $template = $candidate; break }
}
if (-not $template) {
  [Console]::Error.WriteLine('未找到 viewer.html。源码仓库请先运行 `node build/build.js`；发布包请确认 viewer.html 与脚本在同一目录。')
  exit 2
}

if (-not $FilePath) {
  if ($NoOpen) { Write-Output $template; exit 0 }
  Start-Process -FilePath $template
  exit 0
}

$FilePath = $FilePath.Trim('"').Trim()
if (-not (Test-Path -LiteralPath $FilePath)) { exit 1 }

$full = (Resolve-Path -LiteralPath $FilePath).Path
$fi = Get-Item -LiteralPath $full
if ($fi.PSIsContainer) { exit 1 }

function ConvertTo-B64([string]$s) {
  return [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($s))
}

$tpl = [System.IO.File]::ReadAllText($template, [System.Text.Encoding]::UTF8)
# Raw bytes are embedded as base64; the viewer auto-detects UTF-8 / GB18030.
$bytes = [System.IO.File]::ReadAllBytes($full)

$name = [System.IO.Path]::GetFileName($full)
$dir = [System.IO.Path]::GetDirectoryName($full)
if ($dir -and -not $dir.EndsWith('\')) { $dir = $dir + '\' }
$baseUrl = ''
try { $baseUrl = ([System.Uri]$dir).AbsoluteUri } catch { $baseUrl = '' }
$time = $fi.LastWriteTime.ToString('yyyy-MM-dd HH:mm')

$html = $tpl.Replace('__DOC_B64__', [Convert]::ToBase64String($bytes))
$html = $html.Replace('__DOC_NAME_B64__', (ConvertTo-B64 $name))
$html = $html.Replace('__DOC_PATH_B64__', (ConvertTo-B64 $full))
$html = $html.Replace('__BASE_URL_B64__', (ConvertTo-B64 $baseUrl))
$html = $html.Replace('__DOC_TIME_B64__', (ConvertTo-B64 $time))

$cacheRoot = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { [System.IO.Path]::GetTempPath() }
$cache = Join-Path $cacheRoot 'MarkdownViewer\cache'
New-Item -ItemType Directory -Force -Path $cache | Out-Null
$sha = [System.Security.Cryptography.SHA1]::Create()
try {
  $viewerTicks = (Get-Item -LiteralPath $template).LastWriteTimeUtc.Ticks.ToString()
  $hb = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($full + '|' + $fi.LastWriteTimeUtc.Ticks.ToString() + '|' + $viewerTicks))
  $hash = ([System.BitConverter]::ToString($hb).Replace('-', '')).Substring(0, 10).ToLower()
} finally {
  $sha.Dispose()
}
$safe = [System.IO.Path]::GetFileNameWithoutExtension($full) -replace '[^\w\-]', '_'
if (-not $safe) { $safe = 'doc' }
$out = Join-Path $cache ($safe + '-' + $hash + '.html')
[System.IO.File]::WriteAllText($out, $html, (New-Object System.Text.UTF8Encoding($false)))

try {
  Get-ChildItem -LiteralPath $cache -Filter '*.html' |
    Sort-Object LastWriteTime -Descending |
    Select-Object -Skip 60 |
    Remove-Item -Force -ErrorAction SilentlyContinue
} catch {}

if ($NoOpen) {
  Write-Output $out
  exit 0
}

Start-Process -FilePath $out
exit 0