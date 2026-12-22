import { validate, mermaid, normalizeFlow } from '../src/lib/flow.js';
import { layoutFlow } from '../src/lib/layout.js';

const API = `${process.env.FLOW_API_URL || 'http://127.0.0.1:4174/api/v1'}`.replace(/\/$/, '');
async function read() {
  const response = await fetch(`${API}/flow`);
  if (!response.ok) throw new Error(`Flow API returned ${response.status}`);
  const value = await response.json();
  return { ...value, flow: normalizeFlow(value.flow) };
}
async function write(flow, revision) {
  const response = await fetch(`${API}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': `"${revision}"` }, body: JSON.stringify(flow) });
  const result = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(result));
  return result;
}
async function call(name, args) {
  if (name === 'get_ui_flow') {
    const value = await read();
    if (!args.group && !args.status) return value;
    const flow = structuredClone(value.flow);
    flow.states = flow.states.filter((state) => (!args.group || state.group === args.group) && (!args.status || state.status === args.status));
    const ids = new Set(flow.states.map((state) => state.id));
    flow.transitions = flow.transitions.filter((transition) => ids.has(transition.from) && ids.has(transition.to));
    flow.stateChanges = flow.stateChanges.filter((change) => ids.has(change.viewId));
    return { ...value, flow };
  }
  if (name === 'validate_ui_flow') return validate(normalizeFlow(args.flow));
  if (name === 'export_ui_flow') { const { flow } = await read(); return args.format === 'mermaid' ? mermaid(flow) : flow; }
  if (name === 'diff_ui_flows') return fetch(`${API}/flow/diff?base=${encodeURIComponent(args.base || 'implemented')}`).then(r => r.json());
  const current = await read();
  const flow = structuredClone(current.flow);
  const removeById = (rows, id, kind) => {
    const index = rows.findIndex((row) => row.id === id);
    if (index < 0) throw new Error(`Unknown ${kind} ${id}`);
    rows.splice(index, 1);
  };
  if (name === 'create_view') flow.states.push(args.view);
  else if (name === 'update_view') { const i = flow.states.findIndex(s => s.id === args.id); if (i < 0) throw new Error(`Unknown view ${args.id}`); if ('id' in args.patch) throw new Error('View IDs are stable and cannot be changed'); flow.states[i] = { ...flow.states[i], ...args.patch }; }
  else if (name === 'delete_view') { removeById(flow.states, args.id, 'view'); flow.transitions = flow.transitions.filter(t => t.from !== args.id && t.to !== args.id); flow.stateChanges = flow.stateChanges.filter(c => c.viewId !== args.id); }
  else if (name === 'create_state_change') flow.stateChanges.push(args.stateChange);
  else if (name === 'update_state_change') { const i = flow.stateChanges.findIndex(c => c.id === args.id); if (i < 0) throw new Error(`Unknown state change ${args.id}`); if ('id' in args.patch) throw new Error('State-change IDs are stable and cannot be changed'); flow.stateChanges[i] = { ...flow.stateChanges[i], ...args.patch }; }
  else if (name === 'delete_state_change') removeById(flow.stateChanges, args.id, 'state change');
  else if (name === 'create_transition') flow.transitions.push(args.transition);
  else if (name === 'update_transition') { const i = flow.transitions.findIndex(t => t.id === args.id); if (i < 0) throw new Error(`Unknown transition ${args.id}`); if ('id' in args.patch) throw new Error('Transition IDs are stable and cannot be changed'); flow.transitions[i] = { ...flow.transitions[i], ...args.patch }; }
  else if (name === 'delete_transition') removeById(flow.transitions, args.id, 'transition');
  else if (name === 'auto_layout') { const layout = await layoutFlow(flow); flow.states = layout.states; flow.transitions = layout.transitions; }
  else throw new Error(`Unknown tool ${name}`);
  const result = validate(flow);
  if (result.errors.length) return { errors: result.errors };
  return write(flow, current.revision);
}

const tools = ['get_ui_flow','validate_ui_flow','create_view','update_view','delete_view','create_state_change','update_state_change','delete_state_change','create_transition','update_transition','delete_transition','auto_layout','diff_ui_flows','export_ui_flow'];
const schemas = {
  get_ui_flow: { group: { type: 'string' }, status: { type: 'string', enum: ['implemented', 'proposed', 'deprecated'] } },
  validate_ui_flow: { flow: { type: 'object' } },
  create_view: { view: { type: 'object', description: 'View record, including a stable id and display label.' } },
  update_view: { id: { type: 'string' }, patch: { type: 'object', description: 'Editable view fields; the stable id is unchanged.' } },
  delete_view: { id: { type: 'string' } },
  create_state_change: { stateChange: { type: 'object', description: 'Detached state-change record with id, viewId, label, status, and notes.' } },
  update_state_change: { id: { type: 'string' }, patch: { type: 'object' } },
  delete_state_change: { id: { type: 'string' } },
  create_transition: { transition: { type: 'object', description: 'Transition record with id, from, to, label, status, and optional secondary flag.' } },
  update_transition: { id: { type: 'string' }, patch: { type: 'object' } },
  delete_transition: { id: { type: 'string' } },
  auto_layout: {},
  diff_ui_flows: { base: { type: 'string' } },
  export_ui_flow: { format: { type: 'string', enum: ['json', 'mermaid'] } }
};
const required = { create_view: ['view'], update_view: ['id','patch'], delete_view: ['id'], create_state_change: ['stateChange'], update_state_change: ['id','patch'], delete_state_change: ['id'], create_transition: ['transition'], update_transition: ['id','patch'], delete_transition: ['id'] };
for await (const chunk of process.stdin) {
  for (const row of chunk.toString().trim().split('\n')) try {
    const message = JSON.parse(row); const out = { jsonrpc: '2.0', id: message.id };
    if (message.method === 'initialize') out.result = { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'ui-flow-editor', version: '0.1.0' } };
    else if (message.method === 'notifications/initialized') continue;
    else if (message.method === 'tools/list') out.result = { tools: tools.map(name => ({ name, description: name.replaceAll('_', ' '), inputSchema: { type: 'object', properties: schemas[name], required: required[name] || [], additionalProperties: false } })) };
    else if (message.method === 'tools/call') { try { const result = await call(message.params.name, message.params.arguments || {}); out.result = { content: [{ type: 'text', text: JSON.stringify(result) }] }; } catch (error) { out.error = { code: -32000, message: error.message }; } }
    else if (message.method === 'ping') out.result = {};
    else out.error = { code: -32601, message: 'Method not found' };
    process.stdout.write(JSON.stringify(out) + '\n');
  } catch {}
}
