# Đóng gói RibbonPen thành .xpi (zip, đường dẫn dùng dấu "/").
# Chạy:  powershell -ExecutionPolicy Bypass -File build.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$ver  = (Get-Content -Raw "$root\manifest.json" | ConvertFrom-Json).version
$out  = Join-Path (Split-Path $root -Parent) "RibbonPen-$ver.xpi"
& (Join-Path $root 'tools\bundle.ps1')
$include = @('manifest.json', 'background.js', 'compose', 'options', 'icons', 'tinymce', 'LICENSES', 'chrome', 'experiments')

Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
if (Test-Path $out) { Remove-Item $out -Force }
$zip = [System.IO.Compression.ZipFile]::Open($out, 'Create')
try {
  foreach ($item in $include) {
    $path = Join-Path $root $item
    $files = if (Test-Path $path -PathType Container) { Get-ChildItem $path -Recurse -File } else { Get-Item $path }
    foreach ($f in $files) {
      $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
      [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $rel, 'Optimal')
    }
  }
} finally { $zip.Dispose() }
Write-Host "Built: $out  ($([math]::Round((Get-Item $out).Length / 1MB, 2)) MB)"
