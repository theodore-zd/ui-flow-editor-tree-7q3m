import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { seed, validate, mermaid, normalizeFlow, diffFlows } from '../src/lib/flow.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultFile = path.join(root, 'data', 'flow.json');
const etagFor = (revision) => `"${revision}"`;

function readFlow(file) {
  return normalizeFlow(JSON.parse(fs.readFileSync(file, 'utf8')));
}

function writeFlow(file, flow) {
  const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify(normalizeFlow(flow), null, 2));
    if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`);
    fs.renameSync(temporary, file);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
}

export function createFlowApi({ file = defaultFile } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(seed, null, 2));
  let revision = Number(readFlow(file)?.revision) || 1;
  const app = express();

  app.use(cors({
    origin(origin, callback) {
      if (!origin || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) callback(null, true);
      else callback(new Error('Origin is not allowed'));
    }
  }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/v1/flow', (_request, response) => {
    const flow = readFlow(file);
    revision = Number(flow.revision) || revision;
    response.set('ETag', etagFor(revision)).json({ flow, revision });
  });

  app.post('/api/v1/validate', (request, response) => {
    const candidate = normalizeFlow(request.body?.flow ?? request.body);
    response.json(validate(candidate));
  });

  app.put('/api/v1/flow', (request, response) => {
    const match = request.get('If-Match');
    if (!match) return response.status(428).json({ code: 'precondition_required', message: 'If-Match with the current ETag is required' });
    if (match !== etagFor(revision)) {
      const flow = readFlow(file);
      revision = Number(flow.revision) || revision;
      return response.status(409).json({ code: 'conflict', message: 'Revision is stale', revision, flow });
    }

    const flow = normalizeFlow(request.body?.flow ?? request.body);
    const result = validate(flow);
    if (result.errors.length) return response.status(422).json({ code: 'invalid_flow', ...result });
    const nextRevision = revision + 1;
    const next = { ...flow, revision: nextRevision };
    try {
      writeFlow(file, next);
    } catch (error) {
      return response.status(500).json({ code: 'storage_error', message: 'Could not save the flow', detail: error.message });
    }
    revision = nextRevision;
    return response.set('ETag', etagFor(revision)).json({ flow: next, revision });
  });

  app.get('/api/v1/flow/diff', (request, response) => {
    const base = request.query.base || 'implemented';
    if (base !== 'implemented') return response.status(400).json({ code: 'unknown_baseline', message: `Unknown baseline ${base}` });
    response.json({ base, ...diffFlows(seed, readFlow(file)) });
  });

  app.get('/api/v1/export', (request, response) => {
    const flow = readFlow(file);
    if (!request.query.format || request.query.format === 'json') return response.json(flow);
    if (request.query.format === 'mermaid') return response.type('text/plain').send(mermaid(flow));
    return response.status(400).json({ code: 'unsupported_format', message: 'Supported formats are json and mermaid' });
  });

  app.use((error, _request, response, _next) => {
    if (error?.type === 'entity.parse.failed') return response.status(400).json({ code: 'invalid_json', message: 'Request body must be valid JSON' });
    response.status(500).json({ code: 'internal_error', message: 'Unexpected API error' });
  });
  return app;
}

export function startFlowApi({ port = Number(process.env.FLOW_API_PORT || 4174), file = process.env.FLOW_DATA_FILE || defaultFile } = {}) {
  const app = createFlowApi({ file });
  const server = app.listen(port, '127.0.0.1', () => console.log(`Flow API on http://127.0.0.1:${server.address().port}`));
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startFlowApi();
