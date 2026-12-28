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
$root = [System.IO.Path]::GetDirectoryName($MyInvocation.MyCommand.Path)
$template = $null
$releaseViewer = [System.IO.Path]::Combine($root, 'viewer.html')
$repoViewer = [System.IO.Path]::Combine([System.IO.Path]::GetDirectoryName($root), 'dist\viewer.html')
if ([System.IO.File]::Exists($releaseViewer)) {
  $template = $releaseViewer
} elseif ([System.IO.File]::Exists($repoViewer)) {
  $template = $repoViewer
}
if (-not $template) {
  [Console]::Error.WriteLine('未找到 viewer.html。源码仓库请先运行 `node build/build.js`；发布包请确认 viewer.html 与脚本在同一目录。')
  exit 2
}

if (-not $FilePath) {
  if ($NoOpen) { Write-Output $template; exit 0 }
  [System.Diagnostics.Process]::Start($template) | Out-Null
  exit 0
}

$FilePath = $FilePath.Trim('"').Trim()
if (-not $FilePath) { exit 1 }
$full = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($FilePath)
if (-not [System.IO.File]::Exists($full)) { exit 1 }

$fi = [System.IO.FileInfo]::new($full)
$cacheRoot = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { [System.IO.Path]::GetTempPath() }
$cache = [System.IO.Path]::Combine($cacheRoot, 'MarkdownViewer', 'cache')
[System.IO.Directory]::CreateDirectory($cache) | Out-Null

# 缓存键：文档完整路径 + 文档 mtime + viewer.html mtime；任一变化都会生成新缓存。
$sha = [System.Security.Cryptography.SHA1]::Create()
try {
  $viewerTicks = ([System.IO.FileInfo]::new($template)).LastWriteTimeUtc.Ticks.ToString()
  $hb = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($full + '|' + $fi.LastWriteTimeUtc.Ticks.ToString() + '|' + $viewerTicks))
  $hash = ([System.BitConverter]::ToString($hb).Replace('-', '')).Substring(0, 10).ToLower()
} finally {
  $sha.Dispose()
}
$safe = [System.IO.Path]::GetFileNameWithoutExtension($full) -replace '[^\w\-]', '_'
if (-not $safe) { $safe = 'doc' }
$out = [System.IO.Path]::Combine($cache, $safe + '-' + $hash + '.html')

# 缓存命中且非空时直接复用，跳过 3.5MB 模板读取 / 5 次整串替换 / 写盘（也避免原地覆盖已有 .html 的慢写）。
$outFi = [System.IO.FileInfo]::new($out)
if (-not ($outFi.Exists -and ($outFi.Length -gt 0))) {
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
  $html = $html.Replace('__DOC_NAME_B64__', [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($name)))
  $html = $html.Replace('__DOC_PATH_B64__', [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($full)))
  $html = $html.Replace('__BASE_URL_B64__', [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($baseUrl)))
  $html = $html.Replace('__DOC_TIME_B64__', [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($time)))

  # 先写同目录临时文件再原子改名，避免并发/中断留下半成品缓存。
  $tmp = $out + '.' + [System.Diagnostics.Process]::GetCurrentProcess().Id + '.tmp'
  try {
    [System.IO.File]::WriteAllText($tmp, $html, [System.Text.UTF8Encoding]::new($false))
    try {
      [System.IO.File]::Move($tmp, $out)
    } catch {
      $existing = [System.IO.FileInfo]::new($out)
      if ($existing.Exists -and $existing.Length -gt 0) {
        # 并发进程已写好同一缓存文件：复用对方产物。
        try { [System.IO.File]::Delete($tmp) } catch {}
      } else {
        try { [System.IO.File]::Delete($out) } catch {}
        try {
          [System.IO.File]::Move($tmp, $out)
        } catch {
          $winner = [System.IO.FileInfo]::new($out)
          if (-not ($winner.Exists -and $winner.Length -gt 0)) { throw }
        }
      }
    }
  } finally {
    if ([System.IO.File]::Exists($tmp)) { try { [System.IO.File]::Delete($tmp) } catch {} }
  }
}

# 缓存目录最多保留 60 份（含当前文档）；仅在超出阈值时才排序清理，避免热路径 Sort-Object 首次加载开销。
try {
  $files = [System.IO.Directory]::GetFiles($cache, '*.html')
  if ($files.Length -gt 60) {
    $others = [System.Collections.Generic.List[string]]::new()
    foreach ($f in $files) {
      if (-not [string]::Equals($f, $out, [System.StringComparison]::OrdinalIgnoreCase)) { $others.Add($f) }
    }
    if ($others.Count -ge 60) {
      $sorted = $others | Sort-Object { [System.IO.File]::GetLastWriteTimeUtc($_) } -Descending
      for ($i = 59; $i -lt $sorted.Count; $i++) {
        try { [System.IO.File]::Delete($sorted[$i]) } catch {}
      }
    }
  }
} catch {}

if ($NoOpen) {
  Write-Output $out
  exit 0
}

[System.Diagnostics.Process]::Start($out) | Out-Null
exit 0