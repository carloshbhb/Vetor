# Blender MCP activation

The repository includes a safe local bootstrap script: `bash video/blender/INSTALL_LOCAL_SAFE.sh`.
It requires Blender and `uv` already installed on the workstation. The script installs the add-on only; the user must enable it in Blender Preferences and configure their MCP client.

Security defaults:
- localhost only; never expose the MCP socket to the public internet or LAN.
- safe mode enabled.
- no firewall changes and no automatic listener startup.
- Blender remains an optional asset-authoring path; exported GLB files must pass the existing provenance/integrity review before production use.

Upstream: https://github.com/ahujasid/mcp-for-blender
