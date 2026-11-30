[CmdletBinding()]
param(
    [string]$HostName = "127.0.0.1",
    [int]$Port = 9876,
    [int]$TimeoutMs = 2500
)

$ErrorActionPreference = "Stop"

if ($HostName -notin @("127.0.0.1", "localhost", "::1")) {
    throw "Security check refused non-loopback MCP host: $HostName"
}

$client = [System.Net.Sockets.TcpClient]::new()
try {
    $task = $client.ConnectAsync($HostName, $Port)
    if (-not $task.Wait($TimeoutMs)) {
        throw ("Blender MCP did not answer at " + $HostName + ":" + $Port + " within " + $TimeoutMs + " ms. Start the add-on in Blender.")
    }
    if (-not $client.Connected) {
        throw ("Blender MCP is not connected at " + $HostName + ":" + $Port + ".")
    }
    Write-Host ("Blender MCP TCP listener is reachable at " + $HostName + ":" + $Port + ".") -ForegroundColor Green
    Write-Host "This verifies the local socket only; it does not authenticate a tool session or prove that the Blender add-on is enabled."
} finally {
    $client.Dispose()
}
