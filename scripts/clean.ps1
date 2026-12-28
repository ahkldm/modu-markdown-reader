param(
  [switch]$Cache,
  [switch]$Dist,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$buildDir = Join-Path $repoRoot 'build'
$distDir = Join-Path $repoRoot 'dist'
$cacheRoot = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { $env:TEMP }
$cacheDir = Join-Path $cacheRoot 'MarkdownViewer\cache'

# Canonical build-stage closure: 8 build inputs (build.js, template.html + 6 vendor files) + 20 KaTeX woff2 fonts = 28 files.
$keepFiles = @(
  'build.js', 'template.html',
  'marked.min.js', 'highlight.min.js', 'katex.min.js', 'katex.min.css',
  'purify.min.js', 'mermaid.min.js'
)
$keepDirs = @('katex-fonts')
$expectedFonts = @(
  'KaTeX_AMS-Regular.woff2','KaTeX_Caligraphic-Bold.woff2','KaTeX_Caligraphic-Regular.woff2',
  'KaTeX_Fraktur-Bold.woff2','KaTeX_Fraktur-Regular.woff2','KaTeX_Main-Bold.woff2',
  'KaTeX_Main-BoldItalic.woff2','KaTeX_Main-Italic.woff2','KaTeX_Main-Regular.woff2',
  'KaTeX_Math-BoldItalic.woff2','KaTeX_Math-Italic.woff2','KaTeX_SansSerif-Bold.woff2',
  'KaTeX_SansSerif-Italic.woff2','KaTeX_SansSerif-Regular.woff2','KaTeX_Script-Regular.woff2',
  'KaTeX_Size1-Regular.woff2','KaTeX_Size2-Regular.woff2','KaTeX_Size3-Regular.woff2',
  'KaTeX_Size4-Regular.woff2','KaTeX_Typewriter-Regular.woff2'
)

$removed = New-Object System.Collections.Generic.List[string]
$problems = New-Object System.Collections.Generic.List[string]

function Remove-ItemSafe([string]$path, [string]$label) {
  if ($DryRun) { $removed.Add("[dry-run] $label") | Out-Null; return }
  Remove-Item -LiteralPath $path -Recurse -Force -ErrorAction Stop
  $removed.Add($label) | Out-Null
}

# 1) Verify the canonical closure before touching anything.
foreach ($f in $keepFiles) {
  if (-not (Test-Path -LiteralPath (Join-Path $buildDir $f) -PathType Leaf)) { $problems.Add("missing canonical build file: $f") | Out-Null }
}
$fontDir = Join-Path $buildDir 'katex-fonts'
foreach ($font in $expectedFonts) {
  if (-not (Test-Path -LiteralPath (Join-Path $fontDir $font) -PathType Leaf)) { $problems.Add("missing KaTeX font: katex-fonts\$font") | Out-Null }
}
foreach ($f in @('mdview.ps1', 'register.ps1', 'uninstall.ps1', 'markdown-viewer.ico', '使用说明.md', '注册.cmd', '卸载注册.cmd')) {
  if (-not (Test-Path -LiteralPath (Join-Path $repoRoot "windows\$f") -PathType Leaf)) { $problems.Add("missing windows runtime file: $f") | Out-Null }
}

# 2) Remove non-canonical scratch items from build/ (idempotent).
if (Test-Path -LiteralPath $buildDir) {
  Get-ChildItem -LiteralPath $buildDir -Force | ForEach-Object {
    if ($_.PSIsContainer) {
      if ($keepDirs -notcontains $_.Name) { Remove-ItemSafe $_.FullName ($_.Name + '\') }
    } else {
      if ($keepFiles -notcontains $_.Name) { Remove-ItemSafe $_.FullName $_.Name }
    }
  }
}

# 3) Remove leftover jobs from the legacy temp build directory (best effort).
$temp = $env:TEMP
$legacyTargets = @()
# yinli-* 是改名后的前缀（见 docs/adr/0005）；modu-* 为改名前的遗留临时项
$legacyPatterns = @(
  'modu-build', 'modu-fixture', 'modu-app.extracted.js', 'modu-viewer-check.html', 'modu-rebuild-check*.html', 'modu-release-*',
  'yinli-build', 'yinli-fixture', 'yinli-app.extracted.js', 'yinli-viewer-check.html', 'yinli-rebuild-check*.html', 'yinli-release-*'
)
foreach ($pattern in $legacyPatterns) {
  Get-ChildItem -LiteralPath $temp -Filter $pattern -ErrorAction SilentlyContinue | ForEach-Object { $legacyTargets += $_.FullName }
}
foreach ($t in ($legacyTargets | Select-Object -Unique)) {
  if ($t -and (Test-Path -LiteralPath $t)) {
    try { Remove-ItemSafe $t ('legacy temp: ' + (Split-Path $t -Leaf)) }
    catch { $problems.Add("could not remove temp leftover ${t}: " + $_.Exception.Message) | Out-Null }
  }
}

# 4) Optional: remove generated dist artifacts (viewer.html, release zip, checksums).
if ($Dist -and (Test-Path -LiteralPath $distDir)) {
  Get-ChildItem -LiteralPath $distDir -Force | ForEach-Object {
    try { Remove-ItemSafe $_.FullName ('dist: ' + $_.Name) }
    catch { $problems.Add("could not remove dist item $($_.Name): " + $_.Exception.Message) | Out-Null }
  }
}

# 5) Optional: purge the runtime cache (never touches source .md files).
if ($Cache -and (Test-Path -LiteralPath $cacheDir)) {
  Get-ChildItem -LiteralPath $cacheDir -Filter '*.html' -File -ErrorAction SilentlyContinue | ForEach-Object {
    try { Remove-ItemSafe $_.FullName ('cache: ' + $_.Name) }
    catch { $problems.Add("could not remove cache item $($_.Name): " + $_.Exception.Message) | Out-Null }
  }
}

$fileCount = (Get-ChildItem -LiteralPath $buildDir -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object).Count
if ($problems.Count -gt 0) {
  Write-Output ("CLOSURE BROKEN ({0} problem(s)):" -f $problems.Count)
  $problems | ForEach-Object { Write-Output ("  ! " + $_) }
  exit 1
}
Write-Output ("clean ok: removed {0} item(s); build closure intact ({1} files: 8 build inputs + 20 fonts = 28)" -f $removed.Count, $fileCount)
$removed | Select-Object -First 40 | ForEach-Object { Write-Output ("  - " + $_) }
if ($removed.Count -gt 40) { Write-Output ("  ... and {0} more" -f ($removed.Count - 40)) }
exit 0