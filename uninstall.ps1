param(
    [string]$DistDir = (Join-Path $env:LOCALAPPDATA 'Programs\Kimi Code\resources\desktop-dist'),
    [switch]$KeepFiles
)
$ErrorActionPreference = 'Stop'
$IndexPath = Join-Path $DistDir 'index.html'
if (-not (Test-Path $IndexPath)) {
    Write-Error "index.html not found in $DistDir"
    exit 1
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Html = [System.IO.File]::ReadAllText($IndexPath)
$HadKcm = $Html.Contains('/kcm/loader.js')

$NewHtml = [regex]::Replace($Html, '\s*<script src="/kwp/loader\.js[^"]*"></script>', '')
[System.IO.File]::WriteAllText($IndexPath, $NewHtml, $Utf8NoBom)

$DstKwp = Join-Path $DistDir 'kwp'
if (-not $KeepFiles -and (Test-Path $DstKwp)) {
    Remove-Item -Path $DstKwp -Recurse -Force
}

$CheckHtml = [System.IO.File]::ReadAllText($IndexPath)
if ($CheckHtml.Contains('kwp/loader.js') -or ($CheckHtml.Contains('/kcm/loader.js')) -ne $HadKcm) {
    Write-Error 'Uninstall verification FAILED'
    exit 1
}
Write-Host 'UNINSTALL OK! Press Ctrl+R in your Kimi Code window to restore the official look.'
