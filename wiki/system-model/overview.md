# System model

**Status: Proposed.** This tool helps designers and coding agents review and edit a model of native Arckius UI states. It is a local design utility; it does not run gameplay or change native-client navigation.

## Concepts

- **State:** a screen, overlay, or external handoff represented in the flow.
- **Transition:** a directed edge between states, labeled with its trigger.
- **Implemented / proposed / deprecated:** lifecycle status for a state or transition; proposed elements are not current game behavior.
- **Baseline:** read-only implemented flow used for comparison.
- **Proposal:** a portable working JSON document that can be edited and reviewed.
- **Layout metadata:** canvas positions and optional bend points; these do not change flow meaning.

JSON is the lossless editable interchange. Mermaid is generated for review. An imported source is never silently overwritten. See the [proposal](../architecture/ui-flow-editor-proposal.md) for full intended behavior.
