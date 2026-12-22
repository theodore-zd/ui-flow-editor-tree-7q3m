# Architecture overview

The browser editor uses a versioned JSON flow model with three first-class record types: views (`states`), directed transitions, and detached view-local state changes. State-change pills connect to their owning view with a dashed line; they never become navigation steps. Return and shared transitions remain real routes and render as subdued dashed cables. The route-layer toggle can hide them when reviewing the forward tree.

The canvas opens with the state navigator collapsed. Right-clicking a view, state-change pill, transition, or empty canvas opens actions for editing, adding, or deleting the relevant graph item. View and state-change editing uses the contextual inspector; stable IDs remain read-only and copyable. The auto-layout command places the Loading → Login/Session Recovery → Main Menu spine and its branches; manual node dragging remains available and clears stale cable routing data.

Transition routing uses orthogonal cables attached to explicit view handles. Transition labels appear when their route is hovered or selected, which keeps the tree readable at a glance. Selecting or hovering a view highlights its connected reachable paths and dims unrelated routes.

The Express API binds to loopback and stores the current working flow in `data/flow.json`, with an ETag revision check on writes. The stdio MCP adapter reads and writes through that API and exposes first-class create, update, and delete operations for views, state changes, and transitions, plus validation, diff, export, and auto-layout. JSON import/export remains the portable handoff when MCP is unavailable; Mermaid is a generated review view.
