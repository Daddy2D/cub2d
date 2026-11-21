$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "release\cuboro-server"

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out | Out-Null
New-Item -ItemType Directory -Path (Join-Path $out "node\bin") | Out-Null

Copy-Item (Join-Path $root "dist") (Join-Path $out "dist") -Recurse
Copy-Item (Join-Path $root "dist-server") (Join-Path $out "dist-server") -Recurse
Copy-Item (Join-Path $root "server\start.cmd") (Join-Path $out "start.cmd")
Copy-Item (Join-Path $root "docs\teacher-guide.md") (Join-Path $out "teacher-guide.md")

$node = (Get-Command node).Source
Copy-Item $node (Join-Path $out "node\bin\node.exe")

Write-Host "Portable server: $out"
