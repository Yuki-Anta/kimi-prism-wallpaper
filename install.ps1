param(
    [string]$DistDir = (Join-Path $env:LOCALAPPDATA 'Programs\Kimi Code\resources\desktop-dist')
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$SrcKwp = Join-Path $Root 'payload\kwp'
$IndexPath = Join-Path $DistDir 'index.html'

if (-not (Test-Path $IndexPath)) {
    Write-Error "index.html not found in $DistDir. Pass -DistDir if your install path is custom."
    exit 1
}
if (-not (Test-Path (Join-Path $SrcKwp 'loader.js'))) {
    Write-Error "payload\kwp\loader.js missing next to install.ps1. Please extract the full release zip."
    exit 1
}

$LoaderPath = Join-Path $SrcKwp 'loader.js'
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
    & node --check $LoaderPath
    if ($LASTEXITCODE -ne 0) { Write-Error "loader.js syntax check failed"; exit 1 }
}

$Mp4Path = Join-Path $SrcKwp 'wallpapers\moonlit-kimi.mp4'
$loaderHash = (Get-FileHash $LoaderPath -Algorithm SHA256).Hash.Substring(0, 10).ToLower()
$mp4Size = (Get-Item $Mp4Path).Length
$Ver = "$loaderHash-$mp4Size"

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Html = [System.IO.File]::ReadAllText($IndexPath)
$HadKcm = $Html.Contains('/kcm/loader.js')

$BakOnce = Join-Path $DistDir 'index.html.bak-kwp'
if (-not (Test-Path $BakOnce)) {
    [System.IO.File]::WriteAllText($BakOnce, $Html, $Utf8NoBom)
}
$BackupsDir = Join-Path $Root 'backups'
New-Item -ItemType Directory -Force -Path $BackupsDir | Out-Null
$Stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
[System.IO.File]::WriteAllText((Join-Path $BackupsDir "index.html.$Stamp.html"), $Html, $Utf8NoBom)

$DstKwp = Join-Path $DistDir 'kwp'
$DstWalls = Join-Path $DstKwp 'wallpapers'
$SrcWalls = Join-Path $SrcKwp 'wallpapers'
if (Test-Path $DstWalls) {
    $Keep = Get-ChildItem $SrcWalls -File | Select-Object -ExpandProperty Name
    Get-ChildItem $DstWalls -File | Where-Object { $Keep -notcontains $_.Name } | ForEach-Object { Remove-Item $_.FullName -Force }
}
Copy-Item -Path $SrcKwp -Destination $DstKwp -Recurse -Force

$CleanHtml = [regex]::Replace($Html, '\s*<script src="/kwp/loader\.js[^"]*"></script>', '')
if (-not $CleanHtml.Contains('</head>')) {
    Write-Error '</head> not found in index.html; aborted.'
    exit 1
}
$Tag = "<script src=""/kwp/loader.js?v=$Ver""></script>"
$NewHtml = $CleanHtml.Replace('</head>', "      $Tag`n</head>")
[System.IO.File]::WriteAllText($IndexPath, $NewHtml, $Utf8NoBom)

$CheckHtml = [System.IO.File]::ReadAllText($IndexPath)
$CountKwp = ([regex]::Matches($CheckHtml, '/kwp/loader\.js')).Count
$KcmOk = ($CheckHtml.Contains('/kcm/loader.js')) -eq $HadKcm
$FilesOk = (Test-Path (Join-Path $DstKwp 'loader.js')) -and (Test-Path (Join-Path $DstKwp 'style.css')) -and (Test-Path $Mp4Path)

Write-Host "Target: $DistDir"
Write-Host "Tag: $Tag"
Write-Host "kwp tag count: $CountKwp (expect 1), KCM preserved: $KcmOk, files ok: $FilesOk"
if ($CountKwp -ne 1 -or -not $KcmOk -or -not $FilesOk) {
    Write-Error 'Post-install verification FAILED'
    exit 1
}
Write-Host ''
Write-Host 'INSTALL OK! Press Ctrl+R in your Kimi Code window (or restart it) to apply.'
