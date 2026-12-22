# System model

**Status: Proposed.** This tool helps designers and coding agents review a model of native Arckius UI views. It is a local design utility; it does not run gameplay or change native-client navigation.

## Concepts

- **View:** a screen, overlay, or external handoff represented by one draggable process node.
- **Decision:** a diamond node with labeled outgoing transitions, such as “valid session?” branching to Main Menu or Login.
- **Start and end:** explicit terminal nodes connected by ordinary transitions. A start node is the entry source; creating any node leaves it disconnected until the user connects it.
- **Transition:** a directed edge between nodes, labeled with its trigger. Forward navigation forms the main tree; return and shared routes remain real transitions in a subdued secondary layer that is visible by default.
- **Variable:** reusable state or UI data stored in a detached catalog. Variables can be attached to views and transitions and appear as chips; unused variables are allowed and show a reference count.
- **Implemented / proposed / deprecated:** lifecycle status for a view or transition; proposed elements are not current game behavior.
- **Baseline:** read-only implemented flow used for comparison.
- **Proposal:** a portable working JSON document that can be edited and reviewed. Legacy JSON state changes normalize into variables and preserve their view attachments.
- **Layout metadata:** canvas positions and optional bend points; these do not change flow meaning. Auto-layout groups the forward tree around the Loading → Login/Session Recovery → Main Menu spine; manual dragging remains available.

JSON is the lossless editable interchange. Mermaid is generated for review. An imported source is never silently overwritten. See the [proposal](../architecture/ui-flow-editor-proposal.md) for full intended behavior.
