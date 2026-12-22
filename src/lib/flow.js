export const seed={schemaVersion:1,flowId:'arckius-ui',title:'Arckius UI flow',revision:1,basedOn:'implemented',states:[
['loading','Loading','screen','auth',60,270],['login','Login','screen','auth',300,120],['main-menu','Main Menu','screen','main',540,270],['creation-tools','Creation Tools','screen','create',780,600],['sprite-creation','Sprite Creation','screen','create',1020,600],['renderer','Renderer','screen','create',540,600],['account','Account','screen','main',780,60],['settings','Settings','screen','main',780,270],['session-recovery','Session Recovery','screen','auth',300,420],['character-select','Character Select','screen','play',780,450],['character-create','Character Create','screen','play',1020,390],['playing','Playing','screen','play',1020,180],['paused','Paused','screen','play',1260,180],['generated-world-confirm','Generated World Confirm','screen','play',1500,60],['run-result','Run Result','screen','play',1500,420]
].map(([id,label,kind,group,x,y])=>({id,label,kind,status:'implemented',group,description:'',notes:({loading:'Check for a valid session. If none exists, continue to Login; if restore fails, offer Session Recovery.',login:'Shown only when no valid session exists. A valid session bypasses Login and continues directly to Main Menu.', 'session-recovery':'Retry session restoration or sign in again; a successful restore returns to Main Menu.', 'main-menu':'Central hub. Open account/settings, choose or create a character, enter play, or open creation tools.'}[id]||''),position:{x,y},tags:[],...(id==='loading'?{entry:true}:{})})),transitions:[
['loading-main-menu','loading','main-menu','valid session'],['loading-login','loading','login','no session'],['loading-session-recovery','loading','session-recovery','restore failure'],
['login-main-menu','login','main-menu','provider sign-in'],['login-account','login','account','account action'],['session-recovery-main-menu','session-recovery','main-menu','retry / successful restore'],['session-recovery-login','session-recovery','login','sign out'],
['main-menu-playing','main-menu','playing','Continue'],['main-menu-character-select','main-menu','character-select','Characters'],['main-menu-creation-tools','main-menu','creation-tools','Creation Tools'],['main-menu-account','main-menu','account','Account'],['main-menu-settings','main-menu','settings','Settings'],
['character-select-create','character-select','character-create','create'],['character-create-character-select','character-create','character-select','created'],['character-select-playing','character-select','playing','resume / start active run'],['character-select-run-result','character-select','run-result','completed run'],
['creation-tools-sprite-creation','creation-tools','sprite-creation','open workshop'],['sprite-creation-creation-tools','sprite-creation','creation-tools','back'],
['account-main-menu','account','main-menu','return_to (often Main Menu; may be Renderer)'],['settings-main-menu','settings','main-menu','return_to (often Main Menu; may be Renderer)'],
['playing-paused','playing','paused','pause'],['playing-run-result','playing','run-result','terminal run'],['paused-playing','paused','playing','resume'],['paused-generated-world-confirm','paused','generated-world-confirm','generate world'],['generated-world-confirm-paused','generated-world-confirm','paused','cancel'],['run-result-character-select','run-result','character-select','return to roster'],
['renderer-account','renderer','account','F1'],['renderer-settings','renderer','settings','F3']
].map(([id,from,to,label])=>({id,from,to,label,status:'implemented',notes:'',secondary:['login-account','session-recovery-login','character-create-character-select','character-select-playing','character-select-run-result','creation-tools-sprite-creation','sprite-creation-creation-tools','account-main-menu','settings-main-menu','playing-paused','playing-run-result','paused-playing','paused-generated-world-confirm','generated-world-confirm-paused','run-result-character-select','renderer-account','renderer-settings'].includes(id)})),variables:[{id:'change-main-menu-visible',label:'Main menu visible',status:'implemented'},{id:'change-loading-check',label:'Session check pending',status:'implemented'},{id:'change-pause-menu-visible',label:'Pause menu visible',status:'implemented'},{id:'change-world-confirm-visible',label:'World confirmation visible',status:'implemented'}],metadata:{source:'Arckius wiki/system-model/experiences/ui-screen-flow-map.md',updatedAt:'',updatedBy:''}};
seed.states.find(s=>s.id==='main-menu').variableIds=['change-main-menu-visible'];seed.states.find(s=>s.id==='loading').variableIds=['change-loading-check'];seed.states.find(s=>s.id==='paused').variableIds=['change-pause-menu-visible'];seed.states.find(s=>s.id==='generated-world-confirm').variableIds=['change-world-confirm-visible'];
export function normalizeFlow(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const flow = structuredClone(value);
  flow.transitions ??= [];
  flow.stateChanges ??= [];
  flow.variables ??= [];
  for (const state of flow.states || []) {
    if (state?.nodeType === 'terminal') state.nodeType = state.entry ? 'start' : 'end';
    if (state?.nodeType === 'start') state.entry = true;
  }
  for (const change of flow.stateChanges) {
    if (!change || typeof change !== 'object') continue;
    if (!flow.variables.some((variable) => variable.id === change.id)) {
      flow.variables.push({ id: change.id, label: change.label, notes: change.notes || '', status: change.status || 'implemented' });
    }
    const view = flow.states?.find((state) => state.id === change.viewId);
    if (view) { view.variableIds ??= []; if (!view.variableIds.includes(change.id)) view.variableIds.push(change.id); }
  }
  for (const transition of flow.transitions) transition.variableIds ??= [];
  flow.stateChanges = [];
  if (Array.isArray(flow.states)) {
    for (const state of flow.states) {
      if (!state || typeof state !== 'object' || Array.isArray(state) || !Array.isArray(state.stateChanges)) continue;
      for (const [index, label] of state.stateChanges.entries()) {
        const id = `${state.id}-change-${index + 1}`;
        flow.variables.push({ id, label, status: 'implemented', notes: '' });
        state.variableIds ??= []; state.variableIds.push(id);
      }
      delete state.stateChanges;
    }
  }
  return flow;
}

const issue = (code, path, message) => ({ code, path, message });
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const usableId = (value) => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value.trim());

export function validate(flow) {
  const errors = [];
  const warnings = [];
  if (!isRecord(flow) || flow.schemaVersion !== 1) {
    return { errors: [issue('schema_version', 'schemaVersion', 'Expected schema version 1')], warnings };
  }

  if (!Array.isArray(flow.states)) errors.push(issue('states_shape', 'states', 'States must be an array'));
  const states = Array.isArray(flow.states) ? flow.states : [];
  if (!states.length) errors.push(issue('empty_flow', 'states', 'At least one state is required'));
  const stateIds = new Set();
  states.forEach((state, index) => {
    if (!isRecord(state)) {
      errors.push(issue('state_shape', `states.${index}`, 'State must be an object'));
      return;
    }
    if (!usableId(state.id) || stateIds.has(state.id)) errors.push(issue('state_id', `states.${index}.id`, 'State IDs must be unique, non-empty, and safe for export'));
    if (usableId(state.id)) stateIds.add(state.id);
    if (typeof state.label !== 'string' || !state.label.trim()) errors.push(issue('state_label', `states.${index}.label`, 'State label is required'));
    if (state.nodeType !== undefined && !['decision', 'start', 'end'].includes(state.nodeType)) errors.push(issue('state_node_type', `states.${index}.nodeType`, 'Node type must be decision, start, or end'));
  });

  if (!Array.isArray(flow.transitions)) errors.push(issue('transitions_shape', 'transitions', 'Transitions must be an array'));
  const transitions = Array.isArray(flow.transitions) ? flow.transitions : [];
  const transitionIds = new Set();
  transitions.forEach((transition, index) => {
    if (!isRecord(transition)) {
      errors.push(issue('transition_shape', `transitions.${index}`, 'Transition must be an object'));
      return;
    }
    if (!usableId(transition.id) || transitionIds.has(transition.id)) errors.push(issue('transition_id', `transitions.${index}.id`, 'Transition IDs must be unique, non-empty, and safe for export'));
    if (usableId(transition.id)) transitionIds.add(transition.id);
    if (!stateIds.has(transition.from) || !stateIds.has(transition.to)) errors.push(issue('missing_state', `transitions.${index}`, 'Transition references a missing state'));
    if (typeof transition.label !== 'string' || !transition.label.trim()) errors.push(issue('transition_label', `transitions.${index}.label`, 'Transition label is required'));
    if (states.find(state => state?.id === transition.from)?.nodeType === 'decision' && typeof transition.label === 'string' && !transition.label.trim()) errors.push(issue('decision_branch_label', `transitions.${index}.label`, 'Decision branches require a label'));
  });

  const variableIds = new Set();
  const variables = Array.isArray(flow.variables) ? flow.variables : [];
  for (const [index, variable] of variables.entries()) {
    if (!isRecord(variable)) { errors.push(issue('variable_shape', `variables.${index}`, 'Variable must be an object')); continue; }
    if (!usableId(variable.id) || variableIds.has(variable.id)) errors.push(issue('variable_id', `variables.${index}.id`, 'Variable IDs must be unique and safe'));
    if (usableId(variable.id)) variableIds.add(variable.id);
    if (typeof variable.label !== 'string' || !variable.label.trim()) errors.push(issue('variable_label', `variables.${index}.label`, 'Variable label is required'));
  }
  for (const [collection, records] of [['states', states], ['transitions', transitions]]) for (const [index, record] of records.entries()) {
    if (!isRecord(record) || record.variableIds === undefined) continue;
    if (!Array.isArray(record.variableIds)) errors.push(issue('variable_refs_shape', `${collection}.${index}.variableIds`, 'Variable references must be an array'));
    else for (const id of record.variableIds) if (!variableIds.has(id)) errors.push(issue('missing_variable', `${collection}.${index}.variableIds`, `Unknown variable: ${id}`));
  }


  const validStates = states.filter((state) => isRecord(state) && usableId(state.id));
  const hasEntry = validStates.some((state) => state.entry);
  if (!hasEntry) warnings.push(issue('no_entry', 'states', 'No entry state is marked'));
  const duplicateRoutes = new Set();
  const outgoing = new Map(validStates.map((state) => [state.id, []]));
  const connected = new Set();
  for (const [index, transition] of transitions.entries()) {
    if (!isRecord(transition) || !stateIds.has(transition.from) || !stateIds.has(transition.to)) continue;
    connected.add(transition.from);
    connected.add(transition.to);
    outgoing.get(transition.from)?.push(transition.to);
    const routeKey = JSON.stringify([transition.from, transition.to, transition.label]);
    if (duplicateRoutes.has(routeKey)) warnings.push(issue('duplicate_transition', `transitions.${index}`, 'Duplicate transition route and trigger'));
    duplicateRoutes.add(routeKey);
  }
  for (const [index, state] of states.entries()) {
    if (isRecord(state) && usableId(state.id) && !connected.has(state.id)) warnings.push(issue('orphan_state', `states.${index}`, 'State has no connected transitions'));
  }
  if (hasEntry) {
    const reachable = new Set(validStates.filter((state) => state.entry).map((state) => state.id));
    const queue = [...reachable];
    while (queue.length) {
      const current = queue.shift();
      for (const target of outgoing.get(current) || []) if (!reachable.has(target)) { reachable.add(target); queue.push(target); }
    }
    for (const [index, state] of states.entries()) {
      if (isRecord(state) && usableId(state.id) && !reachable.has(state.id)) warnings.push(issue('unreachable_state', `states.${index}`, 'State is not reachable from an entry state'));
    }
  }
  return { errors, warnings };
}

function safeMermaidId(value, used) {
  const raw = String(value ?? 'missing');
  let base = raw.replace(/[^A-Za-z0-9_]/g, '_');
  if (!/^[A-Za-z_]/.test(base)) base = `n_${base}`;
  let result = base;
  let suffix = 2;
  while (used.has(result)) result = `${base}_${suffix++}`;
  used.add(result);
  return result;
}

function escapeMermaidLabel(value) {
  return String(value ?? '').replaceAll('\\', '\\\\').replaceAll('"', '\\"').replace(/[\r\n]+/g, ' ').replaceAll('|', '/');
}

export function mermaid(flow) {
  const states = Array.isArray(flow?.states) ? flow.states.filter(isRecord) : [];
  const transitions = Array.isArray(flow?.transitions) ? flow.transitions.filter(isRecord) : [];
  const used = new Set();
  const ids = new Map(states.map((state) => [state.id, safeMermaidId(state.id, used)]));
  const lines = ['flowchart LR', ...states.map((state) => {
    const label = escapeMermaidLabel(state.label);
    if (state.nodeType === 'decision') return `  ${ids.get(state.id)}{"${label}"}`;
    if (state.nodeType === 'start' || state.nodeType === 'end' || state.nodeType === 'terminal') return `  ${ids.get(state.id)}(["${label}"])`;
    return `  ${ids.get(state.id)}["${label}"]`;
  })];
  for (const transition of transitions) {
    const from = ids.get(transition.from) || safeMermaidId(transition.from, used);
    const to = ids.get(transition.to) || safeMermaidId(transition.to, used);
    lines.push(`  ${from} -->|${escapeMermaidLabel(transition.label)}| ${to}`);
  }
  return lines.join('\n');
}

function comparable(record, type) {
  const value = { ...record };
  if (type === 'states') delete value.position;
  if (type === 'transitions') delete value.route;
  return value;
}

export function diffFlows(base, current) {
  const result = { added: [], changed: [], removed: [] };
  for (const type of ['states', 'transitions', 'variables']) {
    const before = new Map((Array.isArray(base?.[type]) ? base[type] : []).filter((record) => isRecord(record) && typeof record.id === 'string').map((record) => [record.id, record]));
    const after = new Map((Array.isArray(current?.[type]) ? current[type] : []).filter((record) => isRecord(record) && typeof record.id === 'string').map((record) => [record.id, record]));
    for (const [id, record] of after) {
      if (!before.has(id)) result.added.push({ type, id, value: record });
      else if (JSON.stringify(comparable(before.get(id), type)) !== JSON.stringify(comparable(record, type))) result.changed.push({ type, id, before: before.get(id), after: record });
    }
    for (const [id, record] of before) if (!after.has(id)) result.removed.push({ type, id, value: record });
  }
  return result;
}
