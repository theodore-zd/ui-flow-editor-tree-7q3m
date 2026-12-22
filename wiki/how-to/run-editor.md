# Run and use the editor

## Launch

From the repository root run `npm install`, then `npm run dev` and open `http://127.0.0.1:5173`. The UI can import/export JSON without the service. To start the loopback API in another terminal, run `npm run start:api`; run the stdio adapter with `npm run start:mcp` after the API is available.

## Edit and hand off

Import a JSON document as a working copy, edit views, decisions, start/end nodes, transitions, and reusable variables, and review the validation summary. New nodes are disconnected; drag from a source port to a target port, or use **＋ Transition** and choose its endpoints in the inspector. Select a view or route to highlight its connected paths. Variables attach through inspector checkboxes and show as chips on views or selected transitions. Use **Design mockup** on a screen to open its low-fidelity wireframe canvas; add, drag, resize, rename, and delete text, button, input, image placeholder, and container elements. Mockups save with the screen in the working JSON. Use the baseline diff to inspect changes, then export JSON or Mermaid. Deleting a view confirms removal of connected transitions. The imported file is not overwritten.

The browser editor keeps edits in memory; export JSON to persist them. Legacy state-change JSON imports as reusable variables and preserves view attachments. The bundled seed flow is a working example, not verified game behavior. Refer to [system model](../system-model/overview.md) for the meaning of statuses and [architecture](../architecture/overview.md) for current UI and API boundaries.

## Run the verification suite

Install Chromium once with `npx playwright install chromium`, then run `npm test`. `npm run test:model` covers model validation, legacy normalization, diffs, Mermaid output, HTTP API behavior, and stdio MCP CRUD, layout, diff, and export operations. `npm run test:e2e` launches an isolated Vite server and exercises the editor canvas, node/edge interactions, inspector fields, context menus, layout, undo/redo, import/export, mockup editing and persistence, and runtime error-free rendering. The tests do not write to the normal API flow file.
