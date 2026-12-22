param(
    [int]$Port = 8080
)

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Listener = New-Object System.Net.HttpListener
$Prefix = "http://localhost:$Port/"
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "Orbital Racer dev server listening at ${Prefix}index.html"

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
}

try {
    while ($Listener.IsListening) {
        $Context = $Listener.GetContext()
        $Request = $Context.Request
        $Response = $Context.Response

        $RelPath = $Request.Url.AbsolutePath.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($RelPath)) {
            $RelPath = "index.html"
        }

        $SafeRel = $RelPath -replace '\.\.', '' -replace '/', '\'
        $FilePath = Join-Path $Root $SafeRel

        if ((Test-Path $FilePath) -and -not (Get-Item $FilePath).PSIsContainer) {
            $Ext = [System.IO.Path]::GetExtension($FilePath).ToLowerInvariant()
            $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
            $Bytes = [System.IO.File]::ReadAllBytes($FilePath)
            $Response.ContentType = $ContentType
            $Response.ContentLength64 = $Bytes.Length
            $Response.Headers.Add("Cache-Control", "no-store")
            $Response.StatusCode = 200
            $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
        } else {
            $NotFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $RelPath")
            $Response.StatusCode = 404
            $Response.ContentType = "text/plain; charset=utf-8"
            $Response.OutputStream.Write($NotFound, 0, $NotFound.Length)
        }
        $Response.OutputStream.Close()
    }
} finally {
    $Listener.Stop()
    $Listener.Close()
}
