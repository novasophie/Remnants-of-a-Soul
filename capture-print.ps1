# capture-print.ps1
# Takes one picture from the X2D camera, saves it in assets\prints and updates the list the
# "My 3d prints" page reads. It only needs the printer on the home network, not the internet.
# Run it by hand to test it, or let Windows run it every hour (see the setup notes).

$folder       = Split-Path -Parent $MyInvocation.MyCommand.Path     # the website folder
$configFile   = Join-Path $folder "print-camera-config.txt"          # your printer's IP and access code
$logFile      = Join-Path $folder "print-camera-log.txt"
$errorFile    = Join-Path $folder "ffmpeg-error.txt"
$printsFolder = Join-Path $folder "assets\prints"

function Write-Log($text) {
    Add-Content -Path $logFile -Value ("{0}  {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm"), $text)
}

# 1. Read the settings: lines like "ip=192.168.1.20"
if (-not (Test-Path $configFile)) { Write-Log "No print-camera-config.txt found"; exit 1 }
$settings = @{}
Get-Content $configFile | ForEach-Object {
    if ($_ -match '^\s*(\w+)\s*=\s*(.+?)\s*$') { $settings[$matches[1]] = $matches[2] }
}
if (-not $settings['ip'] -or -not $settings['code']) { Write-Log "ip or code is missing in the config"; exit 1 }
$ffmpeg = if ($settings['ffmpeg']) { $settings['ffmpeg'] } else { "ffmpeg" }
$url = "rtsps://bblp:$($settings['code'])@$($settings['ip']):322/streaming/live/1"

# 2. Take one picture (named after the date and time, e.g. 2026-12-27_15-00.jpg)
New-Item -ItemType Directory -Force -Path $printsFolder | Out-Null
$name   = (Get-Date -Format "yyyy-MM-dd_HH-mm") + ".jpg"
$target = Join-Path $printsFolder $name
$arguments = "-y -rtsp_transport tcp -i `"$url`" -frames:v 1 -q:v 3 `"$target`""

$process = Start-Process -FilePath $ffmpeg -ArgumentList $arguments -NoNewWindow -PassThru -RedirectStandardError $errorFile
if (-not $process.WaitForExit(60000)) {
    $process.Kill()
    Write-Log "The camera did not answer within 60 seconds"
    exit 1
}
if ($process.ExitCode -ne 0 -or -not (Test-Path $target)) {
    Write-Log "The picture failed, see ffmpeg-error.txt"
    exit 1
}
Write-Log "Saved $name"

# 3. Update the list the website reads: newest picture first
$names = Get-ChildItem -Path $printsFolder -Filter *.jpg | Sort-Object Name -Descending | ForEach-Object { $_.Name }
$json = ConvertTo-Json -InputObject @($names)
[System.IO.File]::WriteAllText((Join-Path $printsFolder "index.json"), $json, (New-Object System.Text.UTF8Encoding $false))
