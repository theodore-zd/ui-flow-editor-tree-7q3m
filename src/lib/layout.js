let elkPromise;
const nodeWidth = 208;

function portId(direction, transitionId) {
  return `${direction}-${transitionId}`;
}

function nodeHeight(flow, state) {
  const incoming = flow.transitions.filter((transition) => transition.to === state.id).length;
  const outgoing = flow.transitions.filter((transition) => transition.from === state.id).length;
  return Math.max(104, (Math.max(incoming, outgoing) + 1) * 22 + 54);
}

export async function layoutFlow(flow) {
  if (!elkPromise) elkPromise = import('elkjs/lib/elk.bundled.js').then(({ default: ELK }) => new ELK());
  const elk = await elkPromise;
  const states = [...flow.states].sort((a, b) =>
    `${a.group || 'ungrouped'}\0${a.kind || 'screen'}\0${a.label}\0${a.id}`.localeCompare(
      `${b.group || 'ungrouped'}\0${b.kind || 'screen'}\0${b.label}\0${b.id}`
    )
  );
  const graph = {
    id: 'flow',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.layered.spacing.nodeNodeBetweenLayers': '120',
      'elk.spacing.nodeNode': '48',
      'elk.spacing.edgeNode': '24',
      'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      'elk.layered.crossingMinimization.forceNodeModelOrder': 'true',
      'elk.padding': '[top=40,left=48,bottom=40,right=48]'
    },
    children: states.map((state) => {
      const inputs = flow.transitions.filter((transition) => transition.to === state.id);
      const outputs = flow.transitions.filter((transition) => transition.from === state.id);
      return {
        id: state.id,
        width: nodeWidth,
        height: nodeHeight(flow, state),
        layoutOptions: { 'elk.portConstraints': 'FIXED_ORDER' },
        ports: [
          ...inputs.map((transition) => ({
            id: portId('in', transition.id), width: 8, height: 8,
            layoutOptions: { 'elk.port.side': 'WEST' }
          })),
          ...outputs.map((transition) => ({
            id: portId('out', transition.id), width: 8, height: 8,
            layoutOptions: { 'elk.port.side': 'EAST' }
          }))
        ]
      };
    }),
    edges: flow.transitions.map((transition) => ({
      id: transition.id,
      sources: [portId('out', transition.id)],
      targets: [portId('in', transition.id)]
    }))
  };

  const result = await elk.layout(graph);
  const positions = new Map(result.children.map((node) => [node.id, { x: node.x, y: node.y }]));
  // Anchor the primary navigation spine and its major branches in a readable tree.
  const anchors = {
    loading: { x: 0, y: 360 }, login: { x: 300, y: 220 }, 'session-recovery': { x: 300, y: 500 },
    'main-menu': { x: 620, y: 360 }, account: { x: 980, y: 60 }, settings: { x: 980, y: 220 },
    'character-select': { x: 980, y: 390 }, 'creation-tools': { x: 980, y: 600 },
    playing: { x: 1340, y: 350 }, 'character-create': { x: 1340, y: 520 }, renderer: { x: 1340, y: 700 },
    paused: { x: 1700, y: 240 }, 'generated-world-confirm': { x: 2060, y: 120 }, 'run-result': { x: 2060, y: 430 },
    'sprite-creation': { x: 1700, y: 690 }
  };
  for (const [id, position] of Object.entries(anchors)) if (positions.has(id)) positions.set(id, position);
  const routes = new Map((result.edges || []).map((edge) => {
    const section = edge.sections?.[0];
    const points = section ? [section.startPoint, ...(section.bendPoints || []), section.endPoint] : [];
    return [edge.id, points.map((point) => ({ x: point.x, y: point.y }))];
  }));
  return {
    states: flow.states.map((state) => ({ ...state, position: positions.get(state.id) || state.position })),
    transitions: flow.transitions.map((transition) => ({ ...transition, route: routes.get(transition.id) || [] }))
  };
}
