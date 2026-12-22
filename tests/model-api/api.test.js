import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createFlowApi } from '../../server/index.js';
import { seed } from '../../src/lib/flow.js';

let directory;
let file;
let server;
let baseUrl;

beforeEach(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-flow-api-'));
  file = path.join(directory, 'flow.json');
  server = createFlowApi({ file }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
});

afterEach(async () => {
  if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  fs.rmSync(directory, { recursive: true, force: true });
});

const getFlow = () => fetch(`${baseUrl}/flow`);

test('API seeds an isolated file and returns a revision ETag', async () => {
  const response = await getFlow();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('etag'), '"1"');
  assert.equal((await response.json()).flow.states.length, seed.states.length);
  assert.ok(fs.existsSync(file));
});

test('PUT requires a current ETag and reports a structured stale-write conflict', async () => {
  const flow = (await (await getFlow()).json()).flow;
  let response = await fetch(`${baseUrl}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(flow) });
  assert.equal(response.status, 428);
  assert.equal((await response.json()).code, 'precondition_required');
  response = await fetch(`${baseUrl}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': '"wrong"' }, body: JSON.stringify(flow) });
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, 'conflict');
});

test('invalid PUT is rejected without changing the stored flow', async () => {
  const before = await (await getFlow()).json();
  const invalid = structuredClone(before.flow);
  invalid.transitions.push({ id: 'broken-link', from: 'missing', to: 'loading', label: 'broken' });
  const response = await fetch(`${baseUrl}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': '"1"' }, body: JSON.stringify(invalid) });
  const body = await response.json();
  assert.equal(response.status, 422);
  assert.equal(body.code, 'invalid_flow');
  assert.ok(body.errors.some((error) => error.code === 'missing_state'));
  assert.deepEqual(await fs.promises.readFile(file, 'utf8'), JSON.stringify(seed, null, 2));
});

test('validate route returns normalized success and structured validation errors', async () => {
  const current = await (await getFlow()).json();
  let response = await fetch(`${baseUrl}/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ flow: current.flow }) });
  assert.equal(response.status, 200);
  let body = await response.json();
  assert.deepEqual(body.errors, []);
  assert.ok(Array.isArray(body.warnings));
  const invalid = structuredClone(current.flow);
  invalid.states[0].label = '';
  response = await fetch(`${baseUrl}/validate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ flow: invalid }) });
  assert.equal(response.status, 200);
  body = await response.json();
  assert.ok(body.errors.some((error) => error.code === 'state_label'));
});

test('diff and export reject unknown baseline and unsupported format with structured errors', async () => {
  let response = await fetch(`${baseUrl}/flow/diff?base=missing`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, 'unknown_baseline');
  response = await fetch(`${baseUrl}/export?format=csv`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, 'unsupported_format');
});

test('valid PUT is atomic, increments ETag, preserves backup, and survives server restart', async () => {
  const flow = (await (await getFlow()).json()).flow;
  flow.title = 'Saved proposal';
  let response = await fetch(`${baseUrl}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': '"1"' }, body: JSON.stringify(flow) });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('etag'), '"2"');
  assert.equal((await response.json()).flow.revision, 2);
  assert.equal(JSON.parse(await fs.promises.readFile(`${file}.bak`, 'utf8')).title, seed.title);

  server.close();
  await new Promise((resolve) => server.once('close', resolve));
  server = createFlowApi({ file }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  response = await getFlow();
  assert.equal(response.headers.get('etag'), '"2"');
  assert.equal((await response.json()).flow.title, 'Saved proposal');
});

test('screen mockup data survives API writes and reads', async () => {
  const flow = (await (await getFlow()).json()).flow;
  const mockup = { width: 390, height: 844, elements: [{ id: 'heading', type: 'text', label: 'Welcome', x: 18, y: 24, width: 180, height: 32, props: {} }] };
  flow.states.find((state) => state.id === 'main-menu').mockup = mockup;
  const response = await fetch(`${baseUrl}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': '"1"' }, body: JSON.stringify(flow) });
  assert.equal(response.status, 200);
  const reloaded = await (await getFlow()).json();
  assert.deepEqual(reloaded.flow.states.find((state) => state.id === 'main-menu').mockup, mockup);
});

test('diff and exports reflect the current flow and Mermaid is safe to render', async () => {
  const flow = (await (await getFlow()).json()).flow;
  flow.states.find((state) => state.id === 'loading').label = 'Loading "safe"';
  flow.transitions.find((transition) => transition.id === 'loading-main-menu').label = 'Ready | continue';
  await fetch(`${baseUrl}/flow`, { method: 'PUT', headers: { 'content-type': 'application/json', 'if-match': '"1"' }, body: JSON.stringify(flow) });
  const diff = await (await fetch(`${baseUrl}/flow/diff?base=implemented`)).json();
  assert.ok(diff.changed.some((change) => change.type === 'states' && change.id === 'loading'));
  assert.ok(diff.changed.some((change) => change.type === 'transitions' && change.id === 'loading-main-menu'));
  const json = await (await fetch(`${baseUrl}/export?format=json`)).json();
  assert.equal(json.states.find((state) => state.id === 'loading').label, 'Loading "safe"');
  const text = await (await fetch(`${baseUrl}/export?format=mermaid`)).text();
  assert.match(text, /flowchart LR/);
  assert.match(text, /Ready \/ continue/);
  assert.match(text, /Loading \\\"safe\\\"/);
  assert.doesNotMatch(text, /flowchart LR[\s\S]*?Ready \| continue/);
});

