# Run and use the editor

## Launch

From the repository root run `npm install`, then `npm run dev` and open `http://127.0.0.1:5173`. The UI can import/export JSON without the service. To start the loopback API in another terminal, run `npm run start:api`; run the stdio adapter with `npm run start:mcp` after the API is available.

## Edit and hand off

Import a JSON document as a working copy, use the state list and inspector to edit it, validate the result, compare it with the imported baseline, and export JSON or Mermaid. Deleting a state confirms removal of connected transitions. The original imported file is not overwritten.

The browser editor currently keeps edits in memory; export JSON to persist them. The seed has the 15 screen labels from the proposal, but no transitions because the referenced source map was absent. Do not infer game paths. See [system model](../system-model/overview.md) for the meaning of state statuses.
