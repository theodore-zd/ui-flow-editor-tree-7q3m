const treePositions = {
  loading: { x: 40, y: 270 },
  login: { x: 370, y: 110 },
  'session-recovery': { x: 370, y: 430 },
  'main-menu': { x: 700, y: 270 },
  account: { x: 1080, y: 30 },
  settings: { x: 1080, y: 190 },
  'character-select': { x: 1080, y: 350 },
  'creation-tools': { x: 1080, y: 510 },
  renderer: { x: 1080, y: 670 },
  playing: { x: 1460, y: 270 },
  'character-create': { x: 1460, y: 450 },
  'sprite-creation': { x: 1460, y: 630 },
  paused: { x: 1840, y: 190 },
  'generated-world-confirm': { x: 2220, y: 70 },
  'run-result': { x: 1840, y: 450 }
};

export async function layoutFlow(flow) {
  const sorted = [...flow.states].sort((a, b) =>
    `${a.group || 'ungrouped'}\0${a.kind || 'screen'}\0${a.label}\0${a.id}`.localeCompare(
      `${b.group || 'ungrouped'}\0${b.kind || 'screen'}\0${b.label}\0${b.id}`
    )
  );
  const positions = new Map();
  let extraIndex = 0;
  for (const state of sorted) {
    const fixed = treePositions[state.id];
    if (fixed) positions.set(state.id, fixed);
    else {
      const sameGroup = sorted.filter((candidate) => candidate.group === state.group && treePositions[candidate.id]);
      const columnX = sameGroup.length ? Math.max(...sameGroup.map((candidate) => treePositions[candidate.id].x)) : 1080;
      positions.set(state.id, { x: columnX, y: 820 + extraIndex++ * 140 });
    }
  }
  return {
    states: flow.states.map((state) => ({ ...state, position: positions.get(state.id) || state.position })),
    // Cables use their actual node handles and are routed by the edge renderer. Clearing stale
    // point arrays is essential when a manual layout or model edit changes the endpoints.
    transitions: flow.transitions.map((transition) => ({ ...transition, route: [] }))
  };
}
