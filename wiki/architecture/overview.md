# Architecture overview

The Svelte editor uses the shared JavaScript flow model and Svelte Flow for a pannable, zoomable graph with draggable state cards, directed edges, controls, and minimap. The state navigator starts collapsed. Screen, overlay, and external handoff states have distinct visual treatments. Hovering a state highlights its reachable incoming and outgoing transitions; hovering an edge highlights it and its endpoints. Clicking pins a highlight and opens the contextual inspector.

The inspector edits user-facing state, transition, and flow fields. IDs are stable, read-only values with copy controls; positions use numeric X/Y controls and canvas dragging. The opt-in auto-layout command uses ELK layered orthogonal routing, groups states by group and kind, and stores node positions plus transition bend points in the portable JSON flow. Manual dragging clears stored cable routes so wires reconnect to the moved node ports.

States may carry optional notes, previewed on cards and fully editable in the inspector. Optional `references` in the JSON flow render as dashed amber explanation links; they are not transitions and are excluded from transition validation and Mermaid export. Auto-layout anchors Loading → Login/Session Recovery → Main Menu, then positions menu branches and shared destinations as a readable tree. References and notes are explanatory only; the transition list remains the gameplay path source of truth.

The Express loopback API and stdio MCP adapter remain separate from the browser editing session. Browser JSON import/export remains portable. See the [proposal](ui-flow-editor-proposal.md) for the intended contracts; API synchronization and proposal-aware diff are still separate follow-up work.
