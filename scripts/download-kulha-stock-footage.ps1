$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$repoRoot = Split-Path -Parent $PSScriptRoot
$videoDirectory = Join-Path $repoRoot 'public/videos'
New-Item -ItemType Directory -Force -Path $videoDirectory | Out-Null

function Test-ValidMp4 {
    param([Parameter(Mandatory = $true)][string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) { return $false }

    $file = Get-Item -LiteralPath $Path
    if ($file.Length -lt 100000) { return $false }

    $stream = [System.IO.File]::OpenRead($Path)
    try {
        if ($stream.Length -lt 12) { return $false }
        $signature = New-Object byte[] 12
        $read = $stream.Read($signature, 0, $signature.Length)
        if ($read -lt 12) { return $false }
        return ([System.Text.Encoding]::ASCII.GetString($signature, 4, 4) -eq 'ftyp')
    }
    finally {
        $stream.Dispose()
    }
}

$clips = @(
    @{
        Name = 'kulha-supermarket-browse.mp4'
        Urls = @(
            'https://www.pexels.com/download/video/5103995/?fps=29.97&h=1080&w=1920',
            'https://www.pexels.com/download/video/5103995/'
        )
        Source = 'https://www.pexels.com/video/woman-checking-products-in-a-shopping-mart-5103995/'
    },
    @{
        Name = 'kulha-supermarket-select.mp4'
        Urls = @(
            'https://www.pexels.com/download/video/5104001/?fps=29.97&h=1080&w=1920',
            'https://www.pexels.com/download/video/5104001/'
        )
        Source = 'https://www.pexels.com/video/customer-picking-food-items-from-a-supermarket-5104001/'
    },
    @{
        Name = 'kulha-supermarket-phone.mp4'
        # 4121685's page still exists, but its download endpoint returned 404.
        # Use a separately verified Pexels download for a customer using a phone
        # at a supermarket checkout, then a grocery-phone fallback if needed.
        Urls = @(
            'https://www.pexels.com/download/video/4121750/',
            'https://www.pexels.com/download/video/4121750/?fps=29.97&h=1080&w=1920',
            'https://www.pexels.com/download/video/8466804/'
        )
        Source = 'https://www.pexels.com/video/smartphone-shopping-supermarket-terminal-4121750/'
    },
    @{
        Name = 'kulha-supermarket-pickup.mp4'
        Urls = @(
            'https://www.pexels.com/download/video/5896101/?fps=29.97&h=1080&w=1920',
            'https://www.pexels.com/download/video/5896101/'
        )
        Source = 'https://www.pexels.com/video/woman-getting-his-items-from-a-man-5896101/'
    }
)

$headers = @{
    'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
    'Referer' = 'https://www.pexels.com/'
}

foreach ($clip in $clips) {
    $destination = Join-Path $videoDirectory $clip.Name
    $temporary = "$destination.download"

    if (Test-ValidMp4 -Path $destination) {
        $existing = Get-Item -LiteralPath $destination
        Write-Host "Already present: $($clip.Name) ($([math]::Round($existing.Length / 1MB, 1)) MB)"
        continue
    }

    if (Test-Path -LiteralPath $destination) {
        Write-Warning "Removing incomplete or invalid file: $destination"
        Remove-Item -LiteralPath $destination -Force
    }

    $downloaded = $false
    $lastError = $null

    foreach ($url in $clip.Urls) {
        if (Test-Path -LiteralPath $temporary) {
            Remove-Item -LiteralPath $temporary -Force
        }

        Write-Host "Downloading $($clip.Name)..."
        try {
            Invoke-WebRequest -Uri $url -OutFile $temporary -MaximumRedirection 10 -UseBasicParsing -Headers $headers

            if (-not (Test-ValidMp4 -Path $temporary)) {
                throw 'The response was not a valid MP4 file (it may be an HTML error page).'
            }

            Move-Item -LiteralPath $temporary -Destination $destination -Force
            $downloaded = $true
            $sizeMb = [math]::Round((Get-Item -LiteralPath $destination).Length / 1MB, 1)
            Write-Host "Saved $destination ($sizeMb MB)"
            break
        }
        catch {
            $lastError = $_.Exception.Message
            Write-Warning "This Pexels download URL failed; trying the next verified source. $lastError"
            if (Test-Path -LiteralPath $temporary) {
                Remove-Item -LiteralPath $temporary -Force
            }
        }
    }

    if (-not $downloaded) {
        throw "Could not download $($clip.Name). Last error: $lastError. Source page: $($clip.Source)"
    }
}

Write-Host ''
Write-Host 'KULHA supermarket footage is ready in public/videos.'
