# 重新注册「墨读 Markdown 阅读器」（.md 默认打开方式、右键菜单、桌面快捷方式）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$psExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$ps1 = Join-Path $root 'mdview.ps1'
$ico = Join-Path $root 'markdown-viewer.ico'
$viewer = $null
foreach ($candidate in @(
  (Join-Path $root 'viewer.html'),
  (Join-Path (Split-Path -Parent $root) 'dist\viewer.html')
)) {
  if (Test-Path -LiteralPath $candidate -PathType Leaf) { $viewer = $candidate; break }
}
if (-not $viewer) {
  Write-Host '未找到 viewer.html：请先运行 `node build/build.js`，或改用已解压的 Release 发布包。' -ForegroundColor Red
  exit 2
}
$cmd = '"' + $psExe + '" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $ps1 + '" "%1"'
$appName = '墨读 Markdown 阅读器'

# 1) ProgID
$prog = 'HKCU:\Software\Classes\MarkdownBrowserView'
New-Item -Path $prog -Force | Out-Null
Set-ItemProperty -Path $prog -Name '(default)' -Value $appName
New-Item -Path "$prog\DefaultIcon" -Force | Out-Null
if (Test-Path -LiteralPath $ico) {
  Set-ItemProperty -Path "$prog\DefaultIcon" -Name '(default)' -Value ($ico + ',0')
} else {
  Set-ItemProperty -Path "$prog\DefaultIcon" -Name '(default)' -Value 'C:\Windows\System32\shell32.dll,71'
}
New-Item -Path "$prog\shell\open\command" -Force | Out-Null
Set-ItemProperty -Path "$prog\shell\open\command" -Name '(default)' -Value $cmd
Set-ItemProperty -Path "$prog\shell\open" -Name 'FriendlyAppName' -Value $appName

# 2) 加入 .md 的 OpenWithProgids，并设为默认打开方式
$owp = 'HKCU:\Software\Classes\.md\OpenWithProgids'
if (-not (Test-Path -LiteralPath $owp)) { New-Item -Path $owp -Force | Out-Null }
New-ItemProperty -Path $owp -Name 'MarkdownBrowserView' -Value '' -PropertyType String -Force | Out-Null
$owp2 = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.md\OpenWithProgids'
if (-not (Test-Path -LiteralPath $owp2)) { New-Item -Path $owp2 -Force | Out-Null }
New-ItemProperty -Path $owp2 -Name 'MarkdownBrowserView' -Value '' -PropertyType String -Force | Out-Null
Set-ItemProperty -Path 'HKCU:\Software\Classes\.md' -Name '(default)' -Value 'MarkdownBrowserView'

# 3) 右键菜单：用墨读打开 Markdown
$sf = 'HKCU:\Software\Classes\SystemFileAssociations\.md\shell\MdBrowserView'
New-Item -Path "$sf\command" -Force | Out-Null
Set-ItemProperty -Path $sf -Name '(default)' -Value '用墨读打开 Markdown'
if (Test-Path -LiteralPath $ico) {
  Set-ItemProperty -Path $sf -Name 'Icon' -Value ($ico + ',0')
}
Set-ItemProperty -Path "$sf\command" -Name '(default)' -Value $cmd

# 4) 桌面快捷方式（同时清理旧版「Markdown 查看器」快捷方式）
$desktop = [Environment]::GetFolderPath('Desktop')
$ws = New-Object -ComObject WScript.Shell
$legacy = Join-Path $desktop 'Markdown 查看器.lnk'
if (Test-Path -LiteralPath $legacy) { Remove-Item -LiteralPath $legacy -Force -ErrorAction SilentlyContinue }
$lnk = $ws.CreateShortcut((Join-Path $desktop '墨读 Markdown 阅读器.lnk'))
$lnk.TargetPath = $viewer
$lnk.WorkingDirectory = Split-Path -Parent $viewer
$lnk.Description = '墨读 · Markdown 阅读器：双击 .md 直接阅读，也可拖入文件或文件夹'
if (Test-Path -LiteralPath $ico) { $lnk.IconLocation = ($ico + ',0') }
$lnk.Save()

Write-Host ''
Write-Host '注册成功：现在双击 .md、右键 .md 或桌面「墨读 Markdown 阅读器」都会用同一个阅读器打开。' -ForegroundColor Green
Write-Host ''