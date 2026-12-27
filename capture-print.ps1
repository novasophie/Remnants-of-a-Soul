# capture-print.ps1
# Takes one picture from the X2D camera, saves it in assets\prints, updates the list the
# "My 3d prints" page reads, writes the next picture time for the countdown, and pushes the
# new files to GitHub. It only needs the printer on the home network and internet for the push.
#
# ---- HOW TO USE IT ----
# Take a picture now (run in PowerShell, from any folder):
#   powershell -ExecutionPolicy Bypass -File "D:\Coding\projects\remnants of a soul\capture-print.ps1"
#
# Check the last lines of the log (should say "Saved ..." and "Pushed the picture to GitHub"):
#   Get-Content "D:\Coding\projects\remnants of a soul\print-camera-log.txt" -Tail 3
#
# Check that the hourly task exists:
#   schtasks /Query /TN "X2D print camera"
#
# Create the hourly task again (only if it is missing):
#   schtasks /Create /TN "X2D print camera" /SC HOURLY /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"D:\Coding\projects\remnants of a soul\capture-print.ps1\"" /F
#
# Delete the hourly task:
#   schtasks /Delete /TN "X2D print camera" /F
#
# Wake-from-sleep is set on the task (Task Scheduler > X2D print camera > Conditions).
# Pictures are pushed with the commit message "printer photo". Errors from ffmpeg go to ffmpeg-error.txt,
# and everything the script does is logged in print-camera-log.txt.
# -----------------------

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
$arguments = "-y -rtsp_transport tcp -tls_verify 0 -i `"$url`" -frames:v 1 -q:v 3 -update 1 `"$target`""

$process = Start-Process -FilePath $ffmpeg -ArgumentList $arguments -NoNewWindow -PassThru -RedirectStandardError $errorFile
if (-not $process.WaitForExit(60000)) {
    $process.Kill()
    Write-Log "The camera did not answer within 60 seconds"
    exit 1
}
if (-not (Test-Path $target)) {
    Write-Log "The picture failed, see ffmpeg-error.txt"
    exit 1
}
Write-Log "Saved $name"

# 3. Update the list the website reads: newest picture first
$names = Get-ChildItem -Path $printsFolder -Filter *.jpg | Sort-Object Name -Descending | ForEach-Object { $_.Name }
$json = ConvertTo-Json -InputObject @($names)
[System.IO.File]::WriteAllText((Join-Path $printsFolder "index.json"), $json, (New-Object System.Text.UTF8Encoding $false))

# 4. Write the time of the next picture (one hour from now) for the countdown on the page
$nextTime = (Get-Date).AddHours(1).ToString("yyyy-MM-ddTHH:mm:ss")
$nextJson = '{"next": "' + $nextTime + '"}'
[System.IO.File]::WriteAllText((Join-Path $printsFolder "next.json"), $nextJson, (New-Object System.Text.UTF8Encoding $false))

# 5. Publish: commit only the pictures folder, labelled "printer photo", and push to GitHub.
#    If the push fails (for example, no internet), the files stay staged and go with the next successful push.
Push-Location $folder
try {
    & git add -- assets/prints | Out-Null
    & git diff --cached --quiet -- assets/prints
    if ($LASTEXITCODE -ne 0) {
        & git commit -m "printer photo" -- assets/prints | Out-Null
        $pushOutput = & git push 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Log "Pushed the picture to GitHub"
        } else {
            Write-Log "The push failed: $($pushOutput -join ' ')"
        }
    }
} catch {
    Write-Log "Git step failed: $($_.Exception.Message)"
} finally {
    Pop-Location
}
