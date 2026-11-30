[CmdletBinding()]
param(
    [switch]$SkipCodexRegistration
)

$ErrorActionPreference = "Stop"

Write-Host "Vetor Blender MCP installer" -ForegroundColor Cyan
Write-Host "This installs the local Blender add-on only. It does not expose a public port."

$uvx = Get-Command uvx -ErrorAction SilentlyContinue
if (-not $uvx) {
    throw "uvx was not found. Install uv from https://docs.astral.sh/uv/ and reopen PowerShell."
}

Write-Host "Installing the official MCP for Blender add-on..."
& uvx mcp-for-blender install-addon
if ($LASTEXITCODE -ne 0) {
    throw "The Blender MCP add-on installer exited with code $LASTEXITCODE."
}

$codex = Get-Command codex -ErrorAction SilentlyContinue
if ($codex -and -not $SkipCodexRegistration) {
    Write-Host "Registering the local MCP in Codex with safe mode and loopback binding..."
    & codex mcp add blender --env BLENDER_MCP_SAFE_MODE=1 --env BLENDER_HOST=127.0.0.1 --env BLENDER_PORT=9876 -- uvx mcp-for-blender
    if ($LASTEXITCODE -ne 0) {
        throw "Codex MCP registration failed. You can copy the JSON configuration from video/blender/README.md."
    }
} else {
    Write-Host "Codex CLI was not found or registration was skipped." -ForegroundColor Yellow
    Write-Host "Add the Blender MCP config manually using the instructions in video/blender/README.md."
}

Write-Host ""
Write-Host "Next local steps:" -ForegroundColor Green
Write-Host "1. Open Blender."
Write-Host "2. Enable Edit > Preferences > Add-ons > Interface: MCP for Blender."
Write-Host "3. In the 3D View press N, open the MCP for Blender panel, and start its server."
Write-Host "4. Keep the server bound to 127.0.0.1:9876. Never expose port 9876 to the internet."
Write-Host "5. Run: powershell -ExecutionPolicy Bypass -File video/blender/check-blender-mcp.ps1"
