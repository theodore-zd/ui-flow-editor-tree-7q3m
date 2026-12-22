# System model

**Status: Proposed.** This tool helps designers and coding agents review and edit a model of native Arckius UI states. It is a local design utility; it does not run gameplay or change native-client navigation.

## Concepts

- **View:** a screen, overlay, or external handoff represented by one draggable node.
- **Transition:** a directed edge between views, labeled with its trigger. Forward navigation forms the main tree; return and shared routes remain real transitions in a subdued secondary layer that is visible by default.
- **State change:** an in-view effect stored separately from transitions, shown as a detached pill with a dashed connector (for example, “Pause menu visible”). It does not add a screen or navigation step.
- **Implemented / proposed / deprecated:** lifecycle status for a state or transition; proposed elements are not current game behavior.
- **Baseline:** read-only implemented flow used for comparison.
- **Proposal:** a portable working JSON document that can be edited and reviewed.
- **Layout metadata:** canvas positions and optional bend points; these do not change flow meaning. Auto-layout groups the forward tree around the Loading → Login/Session Recovery → Main Menu spine; manual dragging remains available.

JSON is the lossless editable interchange. Mermaid is generated for review. An imported source is never silently overwritten. See the [proposal](../architecture/ui-flow-editor-proposal.md) for full intended behavior.
