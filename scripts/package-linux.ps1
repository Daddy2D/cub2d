$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root "dist-standalone"
$out = Join-Path $root "release\cuboro-linux"

if (-not (Test-Path $source)) {
  throw "Сначала выполните npm run build:standalone"
}
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out | Out-Null

Copy-Item $source (Join-Path $out "dist") -Recurse
Copy-Item (Join-Path $root "server\serve.py") (Join-Path $out "serve.py")
Copy-Item (Join-Path $root "server\start.sh") (Join-Path $out "start.sh")
Copy-Item (Join-Path $root "server\install.sh") (Join-Path $out "install.sh")
Copy-Item (Join-Path $root "server\check.sh") (Join-Path $out "check.sh")
Copy-Item (Join-Path $root "docs\linux-offline.md") (Join-Path $out "README-linux.md")
Copy-Item (Join-Path $root "docs\teacher-guide.md") (Join-Path $out "teacher-guide.md")

# Linux scripts must have LF endings and no BOM.
foreach ($name in @("start.sh", "install.sh", "check.sh", "serve.py")) {
  $path = Join-Path $out $name
  $text = [System.IO.File]::ReadAllText($path).Replace("`r`n", "`n").Replace("`r", "`n")
  [System.IO.File]::WriteAllText($path, $text, [System.Text.UTF8Encoding]::new($false))
}

$archive = Join-Path $root "release\cuboro-linux.tar.gz"
if (Test-Path $archive) { Remove-Item $archive -Force }
python (Join-Path $root "scripts\make-linux-tar.py") $out $archive
$hash = (python -c "import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" $archive).Trim()
"$hash  cuboro-linux.tar.gz" | Set-Content -Path (Join-Path $root "release\cuboro-linux.sha256") -Encoding ascii

Write-Host "Linux package: $out"
Write-Host "Archive: $archive"
Write-Host "SHA256: $hash"
