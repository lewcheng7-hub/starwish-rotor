param([string]$Zig = "zig", [string]$SdkArchive = "")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $root ".build"
New-Item -ItemType Directory -Path $build -Force | Out-Null
Push-Location $build
try {
    py -3 "$root/tools/build.py"
    if ($LASTEXITCODE -ne 0) { throw "Web build failed" }
    if (!$SdkArchive) {
        $SdkArchive = Join-Path $build "webview2-1.0.3650.58.zip"
        if (!(Test-Path $SdkArchive)) {
            Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3650.58/microsoft.web.webview2.1.0.3650.58.nupkg" -OutFile $SdkArchive
        }
    }
    if ((Get-FileHash -LiteralPath $SdkArchive -Algorithm SHA256).Hash -ne "911A472128C82AC8BAA0C486C23342CC9DD6E7DC50D754E676726642CA065C60") { throw "Unexpected WebView2 SDK" }
    Expand-Archive -LiteralPath $SdkArchive -DestinationPath wv -Force
    Copy-Item "$root/desktop/*" -Destination . -Force
    Copy-Item -LiteralPath "$root/play/星愿手记_轮盘篇.html" -Destination StarWish.html -Force
    & $Zig cc -I. -Iwv/build/native/include -target x86_64-windows-gnu -Os "-Wl,--subsystem,windows" -s -Werror -Wall -Wextra -Wno-unknown-pragmas host.c wish.rc -o StarWish.exe -luser32 -lole32 -lshell32 -lversion -lshlwapi -ladvapi32 -lgdi32
    if ($LASTEXITCODE -ne 0) { throw "Windows build failed" }
    py -3 pecheck.py
    if ($LASTEXITCODE -ne 0) { throw "EXE resources did not pass verification" }
    Write-Output "Verified build at $build/StarWish.exe"
} finally { Pop-Location }
