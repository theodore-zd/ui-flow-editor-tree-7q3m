# UI flow editor proposal

**Status: Proposed; awaiting approval.** This document proposes a local tool for mapping, editing, and iterating on Arckius UI page and state flows. It does not change the game UI or establish new gameplay behavior. The current [screen flow map](ui-screen-flow-map.md) remains the implementation inventory and source of truth until a proposal is reviewed and implemented.

## Goal

Provide a local node-graph workspace where a designer can visually inspect and edit UI states and transitions, while Codex can read the current flow, suggest changes, and apply approved edits through a structured interface. The result must be easy to review and hand back for native-client implementation.

## Non-goals

- A browser client for Arckius gameplay or a replacement for the native client.
- A production design suite with accounts, cloud sync, collaboration presence, or hosted storage.
- Automatic changes to Rust source code. Flow proposals are inputs to implementation work, not executable game navigation.
- Treating every in-screen overlay or component as a separate page. The inventory should distinguish screens from overlays and reusable UI roots.

## Proposed operating model

The tool is a standalone repository under `~/Work/ui-flow-editor`, separate from the Arckius game repository. It is a local Svelte browser app served from the developer's machine. A versioned JSON document is the canonical editable flow model. The browser editor and an MCP adapter use the same model and storage API. The tool renders a graph and imports/exports portable flow files. It does not need durable proposal history: the user or an agent can save a JSON file in a repository, open/import it in the editor, make changes, and export a revised file. The existing Markdown map stays hand-maintained until an explicit generation/synchronization decision is approved.

```text
Browser editor ----\
                    > local flow service ----> flow.json
Codex MCP adapter -/          |
                               +--> validate / export bundle
```

The service binds to loopback by default. It has no external network requirement. The MCP adapter should use stdio and call the local service or a shared library; it must not expose a network MCP endpoint. File import/export is the primary portability mechanism: files can live in any repository and be read or written by the user or an agent without requiring the editor to be running. MCP is a convenience for direct interaction when connected, not a prerequisite.

## User experience

### Main workspace

- A free graph canvas is the primary workspace, informed by the supplied node-graph references. States appear as compact cards with named input/output ports; transitions connect ports as orthogonal cables. Screen, overlay, and external handoff states have distinct card treatments. Cards prioritize state names and concise metadata. The appearance should remain a reference, not a pixel-level clone.
- Use a subtle canvas grid, pan, zoom, fit-to-content, selection, and a minimap/navigation overview. Dragging a card changes only its diagram position; connect from output to input by dragging ports.
- Wires are directed and labeled with the transition trigger on hover or selection. Hovering a state highlights its reachable incoming and outgoing paths; hovering a transition highlights that cable and its endpoints. Clicking pins the highlight and opens the inspector. Dim unrelated nodes and wires while a path is focused. Use restrained color to distinguish wire/status semantics, with text or shape cues so color is not the only signal.
- Card ports represent incoming/outgoing transitions, not game runtime data types. A state can have many connections and branch paths should remain clear.
- A searchable state list provides reliable selection and navigation for large or crowded diagrams.
- Selecting a state or transition opens a simple inspector for editing all user-facing fields. Stable IDs are read-only with copy controls; state positions have numeric X/Y controls synchronized with dragging. Flow title and based-on value are editable in flow settings.
- The state navigator starts collapsed. An explicit auto-layout command groups states by group and kind, uses layered orthogonal routing to reduce crossings, and leaves subsequent node dragging available.
- A preview/export view renders Mermaid text and a readable state/transition summary.
- A status indicator shows saved, unsaved, invalid, or stale/conflicted state.
- Import a JSON flow file as the working document and export edits as a new JSON bundle; never silently overwrite the imported source file.

### Editing actions

- Add, rename, describe, categorize, and remove a state.
- Mark entry states and terminal/result states; permit multiple entry/terminal markers where the flow requires them.
- Add, edit, and remove a directed transition with a trigger/label and optional notes.
- Connect states on canvas by dragging output to input; provide inspector/list creation as a keyboard-accessible alternative.
- Mark elements as implemented, proposed, or deprecated. Proposed changes are visually distinct and cannot be mistaken for current behavior.
- Run auto-layout as an undoable command; layout must never rearrange the diagram automatically on load.
- Undo/redo and confirm destructive deletion. Removing a state with connected transitions should offer to remove the connections too, with the count shown.
- Duplicate a flow as a working proposal; compare against the baseline and show added, changed, and removed states/transitions.
- Save a named proposal/revision and export/import a JSON bundle. Export Mermaid for lightweight review, but treat JSON as the lossless interchange format.

### Review workflow

1. Open/import a flow JSON file, such as the implementation inventory committed in a repository.
2. Keep the original file unchanged while editing in memory or in a separate working copy.
3. Edit graph elements and annotate rationale/questions.
4. Validate IDs and references; inspect a diff against baseline.
5. Export revised JSON and Mermaid, or give the saved JSON file to Codex to inspect, suggest, or edit.
6. Import an agent-edited JSON file to review it in the graph, or hand the exported file back for implementation. Only after approval should native-client implementation and the canonical screen map be updated.

## Data model

Use a JSON schema with an explicit schema version and stable string IDs. Suggested initial shape:

```json
{
  "schemaVersion": 1,
  "flowId": "arckius-ui",
  "title": "Arckius UI flow",
  "revision": 1,
  "basedOn": "implemented",
  "states": [
    {
      "id": "login",
      "label": "Login",
      "kind": "screen",
      "status": "implemented",
      "group": "auth",
      "description": "Sign in or open account actions.",
      "position": { "x": 80, "y": 120 },
      "tags": []
    }
  ],
  "transitions": [
    {
      "id": "login-main-menu",
      "from": "login",
      "to": "main-menu",
      "label": "provider sign-in succeeds",
      "status": "implemented",
      "notes": "Returns to native client after provider authentication."
    }
  ],
  "metadata": { "updatedAt": "", "updatedBy": "" }
}
```

State `kind` should initially cover `screen`, `overlay`, and `external` (for example, an identity-provider browser handoff). Group is a display grouping, not a behavioral hierarchy. State fields should be optional where they are only editorial. Transition direction is explicit; conditional paths are separate edges. Store layout coordinates in JSON so the graph opens predictably. Never derive stable IDs from mutable labels.

Transitions are stored independently of wire routing. Optional orthogonal bend-point coordinates are presentation metadata and can be discarded without changing meaning. Auto-layout stores node coordinates and calculated bend points in the portable JSON document; manual movement clears affected cable routes.

The current flow should seed these 15 implemented `Screen` values: Loading, Login, Main Menu, Creation Tools, Sprite Creation, Renderer, Account, Settings, Session Recovery, Character Select, Character Create, Playing, Paused, Generated World Confirm, and Run Result. The map should also record the HUD/map overlay under Playing as an overlay/component annotation, not an invented `Screen`. Flag unclear paths as notes or open questions instead of asserting behavior.

## Local API

Provide a small, versioned HTTP API on loopback for browser/editor access and MCP adapter calls. Initial endpoints:

| Method and path | Purpose |
|---|---|
| `GET /api/v1/flow` | Read current flow, revision, and ETag. |
| `PUT /api/v1/flow` | Replace flow using optimistic concurrency (`If-Match` revision/ETag); validate before write. |
| `POST /api/v1/validate` | Return schema and semantic validation errors without writing. |
| `GET /api/v1/flow/diff?base=...` | Compare a named proposal with a baseline/revision. |
| `GET /api/v1/export?format=mermaid` | Export Mermaid generated from validated flow data. |

Return structured errors with stable codes, field paths, and human-readable messages. Reject stale writes with a conflict response and include the latest revision so the editor can reload/compare. Writes should be atomic (write temporary sibling file then rename) and preserve a backup/revision. Do not allow arbitrary file paths from API callers.

## MCP interface

Expose a small set of intent-level stdio MCP tools, backed by the API/model layer:

- `get_ui_flow`: read baseline or a named proposal, with optional group/status filters.
- `validate_ui_flow`: validate a proposed document or requested operations and return errors/warnings.
- `propose_ui_flow_changes`: produce a structured change set (add/update/remove state or transition) without mutating storage.
- `apply_ui_flow_changes`: apply a validated change set to a named proposal only, requiring the expected revision. Never write to the implemented baseline implicitly.
- `diff_ui_flows`: summarize differences between baseline and proposal.
- `export_ui_flow`: return JSON or Mermaid content for review/handoff.

MCP edits should be auditable: include actor, timestamp, base revision, and concise change summary in revision history. Deletions and bulk edits require explicit operations in the submitted change set; tool behavior must not infer removals from omitted data. The UI should show an MCP-originated change and refresh or report a conflict when local edits are unsaved.

## Validation rules

- IDs are unique, stable, non-empty, and safe for export.
- Every transition references an existing state; transition IDs are unique.
- State labels and transition labels are non-empty after trimming.
- At least one state exists. Entry-state count may be zero for a partial proposal but should warn; no graph reachability rule should reject intentional branches or isolated sketches.
- Duplicate edges are warnings, not errors, because parallel triggers may be intentional.
- The tool reports orphaned states and unreachable states as advisory warnings only.
- Unknown schema versions fail clearly; migration behavior must be explicit.
- Export escaping prevents labels from breaking Mermaid syntax.

## Storage and portability

The tool has its own repository at `~/Work/ui-flow-editor`, with reference images in `reference-images/`. Keep implementation, docs, and tool data there. Keep JSON bundles portable and human-readable. The tool may ship with a read-only example/baseline JSON file derived from the current screen map. Working edits are portable documents saved through browser download/file picker; no durable proposal database/history is required. Avoid credentials, personal data, or dependencies on game services.

## Visual references

Two user-provided images are saved in the tool repository:

- `reference-images/shader-node-graph.png`: dark grid canvas, compact functional cards, colored ports and wires, minimap.
- `reference-images/automation-node-graph.png`: connected action/state cards with curved edges and inline parameter controls.

Use them to guide graph interaction and hierarchy. Arckius UI state cards prioritize page/state labels and transition conditions; the reference parameter controls are not required for game-flow states.

## Implementation phases

1. **Model and seed:** schema, validation, example implemented flow, JSON import/export.
2. **Svelte editor:** graph canvas, list/inspector, create/edit/delete, labeled transitions, undo/redo, working-copy dirty state, and optional baseline diff.
3. **Local service:** loopback API, atomic writes, optimistic concurrency, and Mermaid export.
4. **MCP adapter:** read, validate, propose, apply-to-proposal, diff, and export tools; confirm it is actually connectable in the target Codex environment.
5. **Handoff and docs:** run instructions, backup/export guidance, design review flow, and update wiki index/current map link.

Keep the first version deliberately small: no accounts, cloud storage, multi-user locks, elaborate auto-layout, or direct Rust code generation. If later use shows these are necessary, propose them separately.

## Acceptance criteria

- A developer can launch the editor locally and see all 15 current screen states and documented transitions.
- The tool clearly distinguishes implemented, proposed, and deprecated items.
- A user can add/edit/remove states and transitions, reposition nodes, undo/redo, save, reload, and export/import without losing supported fields.
- An imported file can be edited and exported as a new file; the original is never silently overwritten. A document can optionally be diffed against the baseline, which is never silently mutated.
- Invalid references and stale writes are explained and recoverable.
- Codex can read the current flow and apply a change set to a proposal through MCP when the adapter is connected; JSON import/export supports the same workflow when it is not.
- Mermaid export is readable and reflects state/transition edits.
- No gameplay flow is moved into a browser; the tool remains a local design utility.

## Decisions awaiting approval

1. Approve the local Svelte editor + shared JSON model + loopback API + stdio MCP adapter direction.
2. Approve JSON as the lossless handoff format and Mermaid as a review/export view.
3. Confirm whether Markdown screen-map generation is wanted later, or keep the Markdown page independently maintained.

Until confirmed, these are proposals and do not alter the game's agreed behavior.
