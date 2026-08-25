import express from 'express';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 10000);
const JWT_SECRET = process.env.JWT_SECRET;
const TEAM_PIN = process.env.TEAM_PIN;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
const DB_API_SECRET = process.env.DB_API_SECRET;
const PUBLIC_CONTROL_ORIGIN = 'https://odonto-excellence-portal.onrender.com';
const DEVICE_EMOJIS = ['🦊','🐼','🦉','🐙','🦁','🐧','🐯','🐨','🦝','🐬','🦄','🐸','🐢','🦜','🐳','🦋','🐝','🦖','🐺','🐻'];

for (const [key, value] of Object.entries({ JWT_SECRET, TEAM_PIN, SUPABASE_URL, SUPABASE_KEY, DB_API_SECRET })) {
  if (!value) throw new Error(`${key} não configurada`);
}
if (JWT_SECRET.length < 24) throw new Error('JWT_SECRET precisa ter pelo menos 24 caracteres');

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '512kb' }));

const assets = {
  '/': ['index.html.gz', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css.gz', 'text/css; charset=utf-8'],
  '/app.js': ['app.js.gz', 'application/javascript; charset=utf-8'],
};
for (const [route, [file, type]] of Object.entries(assets)) {
  app.get(route, (_req, res) => {
    res.set('Content-Type', type);
    res.set('Content-Encoding', 'gzip');
    res.set('Cache-Control', route === '/' ? 'no-cache' : 'public, max-age=3600');
    res.send(fs.readFileSync(path.join(__dirname, 'public', file)));
  });
}

async function callRpc(fn, body) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const bodyText = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${bodyText.slice(0, 500)}`);
  return bodyText ? JSON.parse(bodyText) : null;
}

const db = (op, payload = {}) => callRpc('oe_acoes_rpc', {
  p_secret: DB_API_SECRET,
  p_op: op,
  p_payload: payload,
});
const presenceDb = (op, payload = {}) => callRpc('oe_acoes_presence', {
  p_secret: DB_API_SECRET,
  p_op: op,
  p_payload: payload,
});

async function ensureSeed() {
  const current = await db('bootstrap');
  if ((current?.leads?.length || 0) >= 265) return;
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'seed-data.json.gz')));
  const seed = JSON.parse(raw.toString('utf8'));
  await callRpc('oe_acoes_seed', { p_secret: DB_API_SECRET, p_seed: seed });
}

const attempts = new Map();
const publicWrites = new Map();
setInterval(() => {
  const cut = Date.now() - 15 * 60e3;
  for (const bucket of [attempts, publicWrites]) {
    for (const [key, values] of bucket) {
      const recent = values.filter((timestamp) => timestamp > cut);
      if (recent.length) bucket.set(key, recent);
      else bucket.delete(key);
    }
  }
}, 10 * 60e3).unref();

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};
const text = (value, max = 250) => {
  const normalized = String(value ?? '').trim();
  return normalized ? normalized.slice(0, max) : null;
};
const money = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(String(value).replace(',', '.'));
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : null;
};
const digits = (value) => {
  const normalized = String(value ?? '').replace(/\D/g, '');
  if (!normalized) return null;
  return normalized.length > 11 ? normalized.slice(-11) : normalized;
};
const deviceId = (req) => text(req.body?.device_id || req.query?.device_id, 80);
const deviceAvatar = (id) => {
  if (!id) return '👤';
  const seed = Number.parseInt(crypto.createHash('sha256').update(id).digest('hex').slice(0, 8), 16);
  return DEVICE_EMOJIS[seed % DEVICE_EMOJIS.length];
};
const publicActor = (req) => {
  const id = deviceId(req);
  return id ? `Dispositivo ${deviceAvatar(id)}` : 'Dispositivo público';
};

function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    req.user = jwt.verify(header.startsWith('Bearer ') ? header.slice(7) : '', JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
  }
}

function publicControl(req, res, next) {
  const origin = req.headers.origin;
  if (origin === PUBLIC_CONTROL_ORIGIN) {
    res.set('Access-Control-Allow-Origin', PUBLIC_CONTROL_ORIGIN);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
  }
  if (req.method === 'OPTIONS') return origin === PUBLIC_CONTROL_ORIGIN ? res.sendStatus(204) : res.sendStatus(403);
  if (origin && origin !== PUBLIC_CONTROL_ORIGIN) return res.status(403).json({ error: 'Origem não autorizada.' });

  const isPresence = req.path === '/presence';
  if (req.method !== 'GET' && !isPresence) {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const recent = (publicWrites.get(ip) || []).filter((timestamp) => now - timestamp < 15 * 60e3);
    if (recent.length >= 300) return res.status(429).json({ error: 'Muitas alterações em pouco tempo. Tente novamente em alguns minutos.' });
    recent.push(now);
    publicWrites.set(ip, recent);
  }
  next();
}
app.use('/api/public', publicControl);

app.get('/api/health', async (_req, res) => {
  try {
    const result = await db('health');
    res.json({ ok: true, service: 'management-control', database: result?.db || 'supabase', time: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ ok: false, error: error.message });
  }
});

app.post('/api/login', (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((timestamp) => now - timestamp < 15 * 60e3);
  if (recent.length >= 12) return res.status(429).json({ error: 'Muitas tentativas. Tente novamente em alguns minutos.' });
  const name = text(req.body?.name, 80);
  const pin = String(req.body?.pin ?? '');
  if (!name || !safeEqual(pin, TEAM_PIN)) {
    recent.push(now);
    attempts.set(ip, recent);
    return res.status(401).json({ error: 'Nome ou código da equipe inválido.' });
  }
  const token = jwt.sign({ name, role: 'team' }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { name } });
});
app.get('/api/me', auth, (req, res) => res.json({ user: { name: req.user.name } }));
app.get('/api/bootstrap', auth, async (_req, res) => res.json(await db('bootstrap')));

app.get('/api/public/bootstrap', async (_req, res) => res.json(await db('bootstrap')));

app.get('/api/public/presence', async (_req, res) => {
  res.json(await presenceDb('list'));
});
app.post('/api/public/presence', async (req, res) => {
  const id = deviceId(req);
  if (!id || !/^[A-Za-z0-9._:-]{12,80}$/.test(id)) return res.status(400).json({ error: 'Dispositivo inválido.' });
  const avatar = deviceAvatar(id);
  const result = await presenceDb('heartbeat', {
    device_id: id,
    avatar_code: avatar,
    activity: text(req.body?.activity, 40) || 'online',
    entity_type: text(req.body?.entity_type, 40),
    entity_id: text(req.body?.entity_id, 120),
    activity_label: text(req.body?.activity_label, 180),
  });
  res.json({ ...result, self: { device_id: id, avatar_code: avatar } });
});

app.post('/api/public/actions', async (req, res) => {
  const date = text(req.body?.date, 10);
  const location = text(req.body?.location, 80) || 'São Francisco';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'Data inválida.' });
  const display = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  const name = text(req.body?.name, 120) || `Ação ${location} ${display}`;
  res.status(201).json(await db('create_action', { date, location, name, campaign: 'Ação de Rua', actor: publicActor(req) }));
});
app.post('/api/public/leads', async (req, res) => {
  const action_id = text(req.body?.action_id, 100);
  const name = text(req.body?.name, 120);
  if (!action_id || !name) return res.status(400).json({ error: 'Ação e nome são obrigatórios.' });
  const phone_raw = text(req.body?.phone_raw, 60);
  const payload = {
    action_id,
    name,
    phone_raw,
    phone_normalized: digits(phone_raw),
    captured_by: text(req.body?.captured_by, 80),
    appointment_note: text(req.body?.appointment_note, 600),
    status: text(req.body?.status, 50) || 'Novo',
    scheduled_by: text(req.body?.scheduled_by, 80),
    outcome: text(req.body?.outcome, 50),
    outcome_date: text(req.body?.outcome_date, 10),
    value: money(req.body?.value),
    actor: publicActor(req),
  };
  res.status(201).json(await db('create_lead', payload));
});
app.patch('/api/public/leads/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Lead inválido.' });
  const allowed = ['name', 'phone_raw', 'captured_by', 'appointment_note', 'status', 'scheduled_by', 'outcome', 'outcome_date', 'value', 'action_id'];
  const payload = { id, actor: publicActor(req) };
  for (const key of allowed) if (Object.hasOwn(req.body || {}, key)) payload[key] = req.body[key];
  if (Object.keys(payload).length === 2) return res.status(400).json({ error: 'Nenhuma alteração informada.' });
  if ('name' in payload) {
    payload.name = text(payload.name, 120);
    if (!payload.name) return res.status(400).json({ error: 'Nome não pode ficar vazio.' });
  }
  for (const [key, max] of [['phone_raw', 60], ['captured_by', 80], ['appointment_note', 600], ['status', 50], ['scheduled_by', 80], ['outcome', 50], ['outcome_date', 10], ['action_id', 100]]) {
    if (key in payload) payload[key] = text(payload[key], max);
  }
  if ('status' in payload && !payload.status) payload.status = 'Novo';
  if ('value' in payload) payload.value = money(payload.value);
  if ('phone_raw' in payload) payload.phone_normalized = digits(payload.phone_raw);
  res.json(await db('update_lead', payload));
});
app.get('/api/public/leads/:id/history', async (req, res) => res.json(await db('lead_history', { id: Number(req.params.id) })));
app.post('/api/public/conversions', async (req, res) => {
  const name = text(req.body?.name, 140);
  if (!name) return res.status(400).json({ error: 'Nome do paciente é obrigatório.' });
  const payload = {
    name,
    effective_date: text(req.body?.effective_date, 10),
    value: money(req.body?.value),
    tool: text(req.body?.tool, 60),
    scheduled_by: text(req.body?.scheduled_by, 80),
    converted_by: text(req.body?.converted_by, 80),
    bonus: money(req.body?.bonus),
    actor: publicActor(req),
  };
  res.status(201).json(await db('create_conversion', payload));
});
app.patch('/api/public/conversions/:id', async (req, res) => {
  const id = Number(req.params.id);
  const allowed = ['name', 'effective_date', 'value', 'tool', 'scheduled_by', 'converted_by', 'bonus'];
  const payload = { id, actor: publicActor(req) };
  for (const key of allowed) if (Object.hasOwn(req.body || {}, key)) payload[key] = req.body[key];
  if (Object.keys(payload).length === 2) return res.status(400).json({ error: 'Nenhuma alteração informada.' });
  for (const [key, max] of [['name', 140], ['effective_date', 10], ['tool', 60], ['scheduled_by', 80], ['converted_by', 80]]) {
    if (key in payload) payload[key] = text(payload[key], max);
  }
  if ('value' in payload) payload.value = money(payload.value);
  if ('bonus' in payload) payload.bonus = money(payload.bonus);
  res.json(await db('update_conversion', payload));
});

app.post('/api/actions', auth, async (req, res) => {
  const date = text(req.body?.date, 10);
  const location = text(req.body?.location, 80) || 'São Francisco';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'Data inválida.' });
  const display = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  const name = text(req.body?.name, 120) || `Ação São Francisco ${display}`;
  res.status(201).json(await db('create_action', { date, location, name, campaign: 'Ação de Rua', actor: req.user.name }));
});
app.post('/api/leads', auth, async (req, res) => {
  const action_id = text(req.body?.action_id, 100);
  const name = text(req.body?.name, 120);
  if (!action_id || !name) return res.status(400).json({ error: 'Ação e nome são obrigatórios.' });
  const phone_raw = text(req.body?.phone_raw, 60);
  res.status(201).json(await db('create_lead', {
    action_id,
    name,
    phone_raw,
    phone_normalized: digits(phone_raw),
    captured_by: text(req.body?.captured_by, 80),
    appointment_note: text(req.body?.appointment_note, 600),
    status: text(req.body?.status, 50) || 'Novo',
    scheduled_by: text(req.body?.scheduled_by, 80),
    outcome: text(req.body?.outcome, 50),
    outcome_date: text(req.body?.outcome_date, 10),
    value: money(req.body?.value),
    actor: req.user.name,
  }));
});
app.patch('/api/leads/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Lead inválido.' });
  const allowed = ['name', 'phone_raw', 'captured_by', 'appointment_note', 'status', 'scheduled_by', 'outcome', 'outcome_date', 'value', 'action_id'];
  const payload = { id, actor: req.user.name };
  for (const key of allowed) if (Object.hasOwn(req.body || {}, key)) payload[key] = req.body[key];
  if (Object.keys(payload).length === 2) return res.status(400).json({ error: 'Nenhuma alteração informada.' });
  if ('name' in payload) {
    payload.name = text(payload.name, 120);
    if (!payload.name) return res.status(400).json({ error: 'Nome não pode ficar vazio.' });
  }
  for (const [key, max] of [['phone_raw', 60], ['captured_by', 80], ['appointment_note', 600], ['status', 50], ['scheduled_by', 80], ['outcome', 50], ['outcome_date', 10], ['action_id', 100]]) {
    if (key in payload) payload[key] = text(payload[key], max);
  }
  if ('status' in payload && !payload.status) payload.status = 'Novo';
  if ('value' in payload) payload.value = money(payload.value);
  if ('phone_raw' in payload) payload.phone_normalized = digits(payload.phone_raw);
  res.json(await db('update_lead', payload));
});
app.get('/api/leads/:id/history', auth, async (req, res) => res.json(await db('lead_history', { id: Number(req.params.id) })));
app.post('/api/conversions', auth, async (req, res) => {
  const name = text(req.body?.name, 140);
  if (!name) return res.status(400).json({ error: 'Nome do paciente é obrigatório.' });
  res.status(201).json(await db('create_conversion', {
    name,
    effective_date: text(req.body?.effective_date, 10),
    value: money(req.body?.value),
    tool: text(req.body?.tool, 60),
    scheduled_by: text(req.body?.scheduled_by, 80),
    converted_by: text(req.body?.converted_by, 80),
    bonus: money(req.body?.bonus),
    actor: req.user.name,
  }));
});
app.patch('/api/conversions/:id', auth, async (req, res) => {
  const id = Number(req.params.id);
  const allowed = ['name', 'effective_date', 'value', 'tool', 'scheduled_by', 'converted_by', 'bonus'];
  const payload = { id, actor: req.user.name };
  for (const key of allowed) if (Object.hasOwn(req.body || {}, key)) payload[key] = req.body[key];
  if (Object.keys(payload).length === 2) return res.status(400).json({ error: 'Nenhuma alteração informada.' });
  for (const [key, max] of [['name', 140], ['effective_date', 10], ['tool', 60], ['scheduled_by', 80], ['converted_by', 80]]) {
    if (key in payload) payload[key] = text(payload[key], max);
  }
  if ('value' in payload) payload.value = money(payload.value);
  if ('bonus' in payload) payload.bonus = money(payload.bonus);
  res.json(await db('update_conversion', payload));
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  const message = String(error.message || '');
  if (message.includes('action_not_found')) return res.status(400).json({ error: 'Ação inválida.' });
  if (message.includes('not_found')) return res.status(404).json({ error: 'Registro não encontrado.' });
  if (message.includes('device_required')) return res.status(400).json({ error: 'Dispositivo inválido.' });
  res.status(500).json({ error: 'Erro interno. Tente novamente.' });
});
app.use((_req, res) => {
  res.set('Content-Type', 'text/html; charset=utf-8');
  res.set('Content-Encoding', 'gzip');
  res.send(fs.readFileSync(path.join(__dirname, 'public', 'index.html.gz')));
});

await ensureSeed();
app.listen(PORT, '0.0.0.0', () => console.log(`Controle de Gestão online na porta ${PORT}`));
