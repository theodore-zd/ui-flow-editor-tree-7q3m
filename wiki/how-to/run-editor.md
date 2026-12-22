# Run and use the editor

## Launch

From the repository root run `npm install`, then `npm run dev` and open `http://127.0.0.1:5173`. The UI can import/export JSON without the service. To start the loopback API in another terminal, run `npm run start:api`; run the stdio adapter with `npm run start:mcp` after the API is available.

## Edit and hand off

Import a JSON document as a working copy, edit views, transitions, and state changes in the inspector, and review the validation summary. Use the baseline diff to inspect changes, then export JSON or Mermaid. Deleting a view confirms removal of connected transitions. The imported file is not overwritten.

The browser editor keeps edits in memory; export JSON to persist them. The bundled seed flow is a working example, not verified game behavior. Refer to [system model](../system-model/overview.md) for the meaning of statuses and [architecture](../architecture/overview.md) for current UI and API boundaries.

## Run the verification suite

Install Chromium once with `npx playwright install chromium`, then run `npm test`. The current suite has 19 model, API, and MCP tests plus 16 real-browser E2E tests. `npm run test:model` covers model validation, normalization, diffs, Mermaid output, HTTP API error/roundtrip/concurrency behavior, and stdio MCP CRUD, layout, diff, and export operations. `npm run test:e2e` launches an isolated Vite server and exercises the editor canvas, node/edge interactions, inspector fields, context menus, layout, undo/redo, import/export, and runtime error-free rendering. The tests do not write to the normal API flow file.
