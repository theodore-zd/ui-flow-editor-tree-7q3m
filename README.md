# UI Flow Editor

Local browser tool for editing portable Arckius UI flow proposals. It does not drive gameplay. The implementation follows the proposed design in [the wiki](wiki/README.md).

## Start

```sh
npm install
npm run dev
```

The browser UI runs at `http://127.0.0.1:5173`. For the local API, in a second terminal run `npm run start:api` (loopback port 4174). For the stdio MCP adapter run `npm run start:mcp` after starting the API and configure that command in an MCP client.

Import and export JSON files through the UI; Mermaid exports are available for review. An imported JSON file is not overwritten. The app starts with a read-only-in-practice example seed and keeps edits in browser memory until exported. API writes use a sibling temporary file, backup, and ETag check.

## Scope note

The source proposal references a separate Arckius screen map, but that file was not present in this repository. The seed includes the 15 named screens from the proposal. Transition paths are intentionally not invented; add documented edges after importing the source inventory.
