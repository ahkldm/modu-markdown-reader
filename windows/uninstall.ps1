# 卸载「墨印狸奴 Markdown 阅读器」的注册项（不会删除查看器文件本身）
$ErrorActionPreference = 'SilentlyContinue'

# 1) 右键菜单
$sf = 'HKCU:\Software\Classes\SystemFileAssociations\.md\shell\MdBrowserView'
if (Test-Path -LiteralPath $sf) { Remove-Item -LiteralPath $sf -Recurse -Force }
foreach ($k in @(
  'HKCU:\Software\Classes\SystemFileAssociations\.md\shell',
  'HKCU:\Software\Classes\SystemFileAssociations\.md',
  'HKCU:\Software\Classes\SystemFileAssociations'
)) {
  if (Test-Path -LiteralPath $k) {
    $item = Get-Item -LiteralPath $k
    $children = @(Get-ChildItem -LiteralPath $k)
    $vals = @($item.GetValueNames() | Where-Object { $_ -ne '' })
    $def = $item.GetValue('')
    if ($children.Count -eq 0 -and $vals.Count -eq 0 -and -not $def) {
      Remove-Item -LiteralPath $k -Force
    }
  }
}

# 2) ProgID 与 OpenWithProgids
if (Test-Path -LiteralPath 'HKCU:\Software\Classes\MarkdownBrowserView') {
  Remove-Item -LiteralPath 'HKCU:\Software\Classes\MarkdownBrowserView' -Recurse -Force
}
$owp1 = 'HKCU:\Software\Classes\.md\OpenWithProgids'
if (Test-Path -LiteralPath $owp1) { Remove-ItemProperty -LiteralPath $owp1 -Name 'MarkdownBrowserView' -Force }
$owp2 = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.md\OpenWithProgids'
if (Test-Path -LiteralPath $owp2) { Remove-ItemProperty -LiteralPath $owp2 -Name 'MarkdownBrowserView' -Force }

# 3) 恢复 .md 的默认打开方式（改回系统默认的空值）
$mdKey = 'HKCU:\Software\Classes\.md'
if (Test-Path -LiteralPath $mdKey) {
  try {
    if ((Get-Item -LiteralPath $mdKey).GetValue('') -eq 'MarkdownBrowserView') {
      Set-ItemProperty -LiteralPath $mdKey -Name '(default)' -Value ''
    }
  } catch {}
}

# 4) 删除桌面快捷方式（含旧版名称）
$desktop = [Environment]::GetFolderPath('Desktop')
foreach ($n in @('墨印狸奴 Markdown 阅读器.lnk', '墨读 Markdown 阅读器.lnk', 'Markdown 查看器.lnk')) {
  $lnk = Join-Path $desktop $n
  if (Test-Path -LiteralPath $lnk) { Remove-Item -LiteralPath $lnk -Force }
}

Write-Host ''
Write-Host '已卸载：.md 的默认打开方式、右键菜单和桌面快捷方式都已移除。' -ForegroundColor Green
Write-Host '查看器文件仍在原文件夹里，没有删除；想再次启用可以重新运行注册。' -ForegroundColor DarkGray
Write-Host ''