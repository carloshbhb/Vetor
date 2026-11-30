#!/usr/bin/env bash
set -euo pipefail

# Run on the workstation that has Blender installed. This script does not open
# network ports, change firewall rules, or enable remote access.
command -v uv >/dev/null 2>&1 || { echo "Install uv first: https://docs.astral.sh/uv/"; exit 1; }
command -v blender >/dev/null 2>&1 || { echo "Blender executable not found; install Blender first."; exit 1; }

echo "Installing the Blender MCP add-on for the current user..."
uvx mcp-for-blender install-addon
cat <<'EOF'
Add-on files installed. Open Blender > Edit > Preferences > Add-ons and enable
the MCP add-on. Keep its listener bound to localhost only and enable safe mode.
Do not expose the MCP socket to LAN/public networks. Configure your MCP client
using the upstream instructions: https://github.com/ahujasid/mcp-for-blender
EOF
