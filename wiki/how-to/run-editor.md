# Run and use the editor

## Launch

From the repository root run `npm install`, then `npm run dev` and open `http://127.0.0.1:5173`. The UI can import/export JSON without the service. To start the loopback API in another terminal, run `npm run start:api`; run the stdio adapter with `npm run start:mcp` after the API is available.

## Edit and hand off

Import a JSON document as a working copy, edit views, decisions, start/end nodes, transitions, and reusable variables, and review the validation summary. New nodes are disconnected; drag from a source port to a target port, or use **Add → Transition** and choose its endpoints in the inspector. Select a view or route to highlight its connected paths. Variables attach through inspector checkboxes and show as chips on views or selected transitions. Use **Design mockup** on a screen to open its low-fidelity wireframe canvas; add, drag, resize, rename, and delete text, button, input, image placeholder, and container elements. Mockups save with the screen in the working JSON. Use the baseline diff to inspect changes, then export JSON or Mermaid. Deleting a view confirms removal of connected transitions. The imported file is not overwritten.

The browser editor keeps edits in memory; export JSON to persist them. Legacy state-change JSON imports as reusable variables and preserves view attachments. The bundled seed flow is a working example, not verified game behavior. Refer to [system model](../system-model/overview.md) for the meaning of statuses and [architecture](../architecture/overview.md) for current UI and API boundaries.

## Run the verification suite

Install Chromium once with `npx playwright install chromium`, then run `npm test`. `npm run test:model` covers model validation, legacy normalization, diffs, Mermaid output, HTTP API behavior, and stdio MCP CRUD, layout, diff, and export operations. `npm run test:e2e` launches an isolated Vite server and exercises the editor canvas, node/edge interactions, inspector fields, context menus, layout, undo/redo, import/export, mockup editing and persistence, and runtime error-free rendering. The tests do not write to the normal API flow file.

### Desktop and phone mockup workspaces

Select a view and choose **Design mockup** to open a dedicated workspace. The **Desktop / Phone** tabs in the top toolbar switches between independent Desktop (1440 × 900) and Phone (390 × 844) layouts. The compact toolbar provides Back to flow, Undo/Redo, Fit, zoom, snapping, and panel toggles. Device tabs stay visible when panels are collapsed. A device design is created when its first component is added. Existing single mockups are preserved in their matching device design.

Insert text, buttons, inputs, image placeholders, containers, or banners. Layers lists components front to back. Shift-click layers or artboard components to select several, then move, align, distribute, duplicate, or delete the selection. Alignment uses the selection bounds; distribution needs three unlocked visible components. Double-click a layer name (or choose Rename) to rename it, drag rows to reorder, or use the Forward/Back buttons. Hide/show and lock/unlock controls sit on each row. Locked layers cannot move, resize, or be deleted; hidden layers remain accessible in Layers. Drag and resize on the artboard or edit exact geometry in Properties. Snapping uses an 8 px grid and nearby canvas/component edges and centers with pink guides; hold Alt during a move or resize to bypass snapping. Desktop and phone layouts are independent and round-trip in JSON/API/MCP view data.

### Compact navigation and shortcuts

**Add** contains View, Decision, Start, End, and Transition. **File & review** contains Import/Export JSON, flow settings, Mermaid preview, and baseline comparison. Menus support arrow keys, Home/End, Escape, and outside-click dismissal. The navigator starts collapsed; the inspector uses compact paired fields.

Outside text fields, Ctrl/⌘ Z undoes, Ctrl/⌘ Shift Z (or Ctrl/⌘ Y) redoes, and Ctrl/⌘ D duplicates a selected view or mockup selection. Delete/Backspace removes the selected view/transition or unlocked mockup elements. Deleting a view still confirms connected-route removal. Duplicated views are disconnected, with independent mockup data. In the designer, arrow keys move a selection 1 px (Shift: 10 px), Ctrl/⌘ A selects visible components, and Escape deselects. Text fields retain their normal keyboard behavior.

The designer has its own undo history: each drag/resize is one step. Desktop and phone changes share that history; undo restores the device associated with the edit. Returning to the flow makes the whole mockup editing session one flow-level undo step. Edits remain in memory until exported.
