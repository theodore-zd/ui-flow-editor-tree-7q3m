# System model

**Status: Proposed.** This tool helps designers and coding agents review and edit a model of native Arckius UI states. It is a local design utility; it does not run gameplay or change native-client navigation.

## Concepts

- **View:** a screen, overlay, or external handoff represented as one node. In-place UI effects such as showing a menu are state-change pills on the view, not additional screens.
- **Transition:** a directed edge between states, labeled with its trigger.
- **State change:** an optional view-local effect shown as a pill (for example, “Pause menu visible”).
- **Implemented / proposed / deprecated:** lifecycle status for a state or transition; proposed elements are not current game behavior.
- **Baseline:** read-only implemented flow used for comparison.
- **Proposal:** a portable working JSON document that can be edited and reviewed.
- **Layout metadata:** canvas positions and optional bend points; these do not change flow meaning.

JSON is the lossless editable interchange. Mermaid is generated for review. An imported source is never silently overwritten. See the [proposal](../architecture/ui-flow-editor-proposal.md) for full intended behavior.
