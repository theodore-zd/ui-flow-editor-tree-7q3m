# Design references

The graph canvas should be the main workspace, with compact state cards, orthogonal cables, a subtle grid, pan/zoom controls, and minimap. The state navigator starts collapsed. Hover previews a state's reachable incoming and outgoing paths or a transition and its endpoints; clicking pins the highlight and opens the inspector. Unrelated nodes and wires dim while a path is focused. Transition labels appear on hover/selection to keep the idle canvas legible.

State notes are editable in the inspector and shown as a two-line card preview when present. The seed overview places Loading and authentication/recovery before Main Menu, then branches from the menu; shared destinations remain single state nodes. Dashed amber reference links explain relationships and are not gameplay transitions. Explicit auto-layout anchors the entry spine and the hub branches, while manual dragging remains available.

Screen, overlay, and external handoff nodes use distinct card treatments. Status remains visible in both text and color. Use the explicit auto-layout command to group by state group and kind and reduce crossings; layout remains manual afterward. Layout coordinates and orthogonal bend points are saved in JSON and cleared or recalculated when graph geometry changes. The inspector owns edits; stable IDs are copyable but not editable, and state coordinates use numeric controls synchronized with dragging.

- [Shader node graph](reference-images/shader-node-graph.png)
- [Automation node graph](reference-images/automation-node-graph.png)
