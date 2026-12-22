import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFlowApi } from '../../server/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const expectedTools = ['get_ui_flow','validate_ui_flow','create_view','update_view','delete_view','create_variable','update_variable','delete_variable','create_transition','update_transition','delete_transition','auto_layout','diff_ui_flows','export_ui_flow'];

let directory;
let server;
let child;
let nextId;
let pending;
let stderr;

beforeEach(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-flow-mcp-'));
  server = createFlowApi({ file: path.join(directory, 'flow.json') }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  child = spawn(process.execPath, ['server/mcp.js'], {
    cwd: root,
    env: { ...process.env, FLOW_API_URL: `http://127.0.0.1:${server.address().port}/api/v1` },
    stdio: ['pipe', 'pipe', 'pipe']
  });
  nextId = 1;
  pending = new Map();
  stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const lines = createInterface({ input: child.stdout });
  lines.on('line', (line) => {
    let message;
    try { message = JSON.parse(line); } catch { stderr += `Invalid stdout: ${line}\n`; return; }
    const resolve = pending.get(message.id);
    if (resolve) { pending.delete(message.id); resolve(message); }
  });
  await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'e2e-test', version: '1' } });
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
});

afterEach(async () => {
  if (child && child.exitCode === null) {
    child.stdin.end();
    await new Promise((resolve) => {
      const timer = setTimeout(() => { child.kill('SIGTERM'); resolve(); }, 2000);
      child.once('exit', () => { clearTimeout(timer); resolve(); });
    });
  }
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  fs.rmSync(directory, { recursive: true, force: true });
});

function rpc(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out waiting for ${method}; stderr=${stderr}`)); }, 3000);
    pending.set(id, (message) => { clearTimeout(timer); resolve(message); });
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
}

async function tool(name, args = {}) {
  const response = await rpc('tools/call', { name, arguments: args });
  if (response.error) return { error: response.error };
  const content = response.result?.content?.find((item) => item.type === 'text')?.text;
  return content === undefined ? response.result : JSON.parse(content);
}

test('initializes with the advertised stdio MCP protocol and lists all first-class tools', async () => {
  const init = await rpc('ping');
  assert.deepEqual(init.result, {});
  const response = await rpc('tools/list');
  const tools = response.result.tools;
  assert.deepEqual(tools.map((item) => item.name), expectedTools);
  for (const item of tools) assert.equal(item.inputSchema.additionalProperties, false);
  assert.deepEqual(tools.find((item) => item.name === 'create_view').inputSchema.required, ['view']);
});

test('unknown tool and missing required arguments return JSON-RPC errors', async () => {
  const unknown = await rpc('tools/call', { name: 'not_a_tool', arguments: {} });
  assert.equal(unknown.error.code, -32000);
  assert.match(unknown.error.message, /Unknown tool/);
  const missing = await rpc('tools/call', { name: 'create_view', arguments: {} });
  assert.ok(missing.result);
  assert.match(missing.result.content[0].text, /errors/);
});

test('reads, validates, applies create/update/delete for view, variable, and transition', async () => {
  const initial = await tool('get_ui_flow');
  assert.equal(initial.flow.states.length, 15);
  assert.equal((await tool('validate_ui_flow', { flow: initial.flow })).errors.length, 0);
  const auth = await tool('get_ui_flow', { group: 'auth' });
  assert.deepEqual(auth.flow.states.map((state) => state.id), ['loading', 'login', 'session-recovery']);
  assert.ok(auth.flow.transitions.every((transition) => auth.flow.states.some((state) => state.id === transition.from) && auth.flow.states.some((state) => state.id === transition.to)));
  assert.equal((await tool('get_ui_flow', { status: 'proposed' })).flow.states.length, 0);

  const view = { id: 'mcp-view', label: 'MCP View', kind: 'screen', status: 'proposed', group: 'test', position: { x: 10, y: 20 } };
  assert.equal((await tool('create_view', { view })).flow.states.at(-1).id, 'mcp-view');
  assert.equal((await tool('update_view', { id: 'mcp-view', patch: { label: 'Edited View' } })).flow.states.at(-1).label, 'Edited View');
  assert.match((await tool('update_view', { id: 'mcp-view', patch: { id: 'renamed' } })).error.message, /stable/);

  const variable = { id: 'mcp-variable', label: 'Visible', status: 'proposed', notes: 'Created by test' };
  assert.equal((await tool('create_variable', { variable })).flow.variables.at(-1).id, 'mcp-variable');
  assert.ok((await tool('get_ui_flow', { group: 'auth' })).flow.variables.some(item => item.id === 'mcp-variable'), 'filtered views keep unused variables in the detached catalog');
  assert.equal((await tool('update_variable', { id: 'mcp-variable', patch: { label: 'Open' } })).flow.variables.at(-1).label, 'Open');
  assert.match((await tool('update_variable', { id: 'mcp-variable', patch: { id: 'renamed' } })).error.message, /stable/);

  const transition = { id: 'mcp-transition', from: 'loading', to: 'mcp-view', label: 'Open view', status: 'proposed', secondary: true };
  assert.equal((await tool('create_transition', { transition })).flow.transitions.at(-1).id, 'mcp-transition');
  assert.equal((await tool('update_transition', { id: 'mcp-transition', patch: { label: 'Continue' } })).flow.transitions.at(-1).label, 'Continue');
  assert.match((await tool('update_transition', { id: 'mcp-transition', patch: { id: 'renamed' } })).error.message, /stable/);

  assert.equal((await tool('delete_transition', { id: 'mcp-transition' })).flow.transitions.some((item) => item.id === 'mcp-transition'), false);
  assert.equal((await tool('delete_variable', { id: 'mcp-variable' })).flow.variables.some((item) => item.id === 'mcp-variable'), false);
  const deleted = await tool('delete_view', { id: 'mcp-view' });
  assert.equal(deleted.flow.states.some((item) => item.id === 'mcp-view'), false);
  assert.equal(deleted.flow.transitions.some((item) => item.to === 'mcp-view'), false);
});

test('MCP view updates preserve screen mockup data', async () => {
  const mockup = { width: 390, height: 844, elements: [{ id: 'cta', type: 'button', label: 'Continue', x: 20, y: 100, width: 120, height: 40, props: {} }] };
  await tool('update_view', { id: 'main-menu', patch: { mockup } });
  const flow = (await tool('get_ui_flow')).flow;
  assert.deepEqual(flow.states.find((state) => state.id === 'main-menu').mockup, mockup);
});

test('rejects invalid operation changes and unknown IDs without persisting', async () => {
  const created = await tool('create_view', { view: { id: 'bad-view', label: '', kind: 'screen', status: 'proposed' } });
  assert.ok(created.errors.some((item) => item.code === 'state_label'));
  assert.match((await tool('update_view', { id: 'missing', patch: { label: 'x' } })).error.message, /Unknown view/);
  assert.match((await tool('delete_transition', { id: 'missing' })).error.message, /Unknown transition/);
  const current = await tool('get_ui_flow');
  assert.equal(current.flow.states.some((item) => item.id === 'bad-view'), false);
});

test('auto-layout, diff, and JSON/Mermaid exports return updated model data', async () => {
  const view = { id: 'layout-view', label: 'Layout View', kind: 'screen', status: 'proposed', group: 'test', position: { x: 0, y: 0 } };
  await tool('create_view', { view });
  const layout = await tool('auto_layout');
  assert.notDeepEqual(layout.flow.states.find((item) => item.id === 'layout-view').position, view.position);
  const diff = await tool('diff_ui_flows', { base: 'implemented' });
  assert.ok(diff.added.some((item) => item.id === 'layout-view'));
  const json = await tool('export_ui_flow', { format: 'json' });
  assert.ok(json.states.some((item) => item.id === 'layout-view'));
  assert.match(await tool('export_ui_flow', { format: 'mermaid' }), /Layout View/);
});

