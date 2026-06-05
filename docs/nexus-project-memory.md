# Nexus project memory

Project: fullstack clinica odontologica funil leads, cadastro p
Kind: fullstack
Last instruction: Eleve o visual para nivel SaaS premium 2026, adicione microinteracoes, CTA claro e mantenha os testes passando.
Updated: 2026-06-05T19:17:39.065Z

## Priority files
- README.md
- package.json
- src/App.jsx
- src/styles.css
- public/index.html
- api/server.js
- supabase/schema.sql

## Engineer notes
The Nexus Engineer must read this context before applying further changes, preserve existing behavior, update preview files, run validation and only publish after the user approves the preview.

## File excerpts

### README.md
```
# fullstack clinica odontologica funil leads, cadastro p

Projeto SaaS full stack criado pelo Agent Nexus.

## O que ja vem pronto

- Interface React/Vite pronta para evoluir.
- Supabase como banco padrao em `supabase/schema.sql`.
- Cliente Supabase em `src/lib/supabaseClient.js`.
- Smoke tests em `tests/smoke.test.mjs`.
- Preview e ZIP pelo Agent Nexus.

## Rodar

```bash
npm install
npm run dev
```

## Banco

1. Rode o SQL de `supabase/schema.sql` no Supabase.
2. Copie `.env.example` para `.env.local`.
3. Preencha as chaves publicas do Supabase.

## Testes

```bash
npm test
```

```

### package.json
```
{
  "name": "fullstack-clinica-odontologica-funil-leads-cadas",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host 0.0.0.0",
    "build": "vite build",
    "start": "node api/server.js",
    "preview": "vite preview --host 0.0.0.0",
    "test": "node tests/smoke.test.mjs"
  },
  "dependencies": {
    "@supabase/supabase-js": "latest",
    "@vitejs/plugin-react": "latest",
    "lucide-react": "latest",
    "react": "latest",
    "react-dom": "latest",
    "vite": "latest"
  },
  "devDependencies": {}
}
```

### src/App.jsx
```
import React from "react";
import { Activity, ArrowRight, CheckCircle2, Command, Database, Layers3, PlayCircle, Rocket, ShieldCheck, Sparkles, Terminal, Users } from "lucide-react";
import { product, metrics, features } from "./data/demoData.js";
import { agentImprovements } from "./data/agentImprovements.js";
import { saveActivity, supabaseReady } from "./lib/supabaseClient.js";



const deliverySteps = [
  "Brief interpretado com foco em produto real",
  "Arquitetura, telas e dados preparados",
  "Supabase conectado como banco padrao",
  "Smoke tests e preview prontos para revisar",
];

const terminalLines = [
  "nexus plan --mode=saas",
  "workspace criado com React, Vite e Supabase",
  "componentes premium, metricas e jornadas geradas",
  "smoke tests: aprovado",
];

export default function App() {
  const [saved, setSaved] = React.useState(false);

  async function handlePrimaryAction() {
    await saveActivity("primary_action", { project: product.name });
    setSaved(true);
  }

  return (
    <main className="shell">
      <div className="ambient ambientOne" />
      <div className="ambient ambientTwo" />

      <header className="topbar">
        <div className="brand">
          <span className="brandMark"><Sparkles size={20} /></span>
          <div>
            <strong>{product.name}</strong>
            <small>{product.domain}</small>
          </div>
        </div>
        <nav>
          <a href="#workspace">Workspace</a>
          <a href="#modules">Modulos</a>
          <a href="#agent">Agent</a>
        </nav>
        <span className={supabaseReady ? "dbStatus connected" : "dbStatus"}>{supabaseReady ? "Supabase conectado" : "Modo demo Supabase"}</span>
      </header>

      <section className="hero">
        <div className="heroCopy">
          <p className="eyebrow">Agent Nexus build 2026</p>
          <h1>{product.domain} com experiencia de SaaS premium.</h1>
          <p className="lead">{product.promise}</p>
          <div className="actions">
            <button onClick={handlePrimaryAction}><Rocket size={18} /> Iniciar operacao</button>
            <a href="#workspace">Ver entrega <ArrowRight size={16} /></a>
          </div>
          {
```

### src/styles.css
```
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,sans-serif;background:#030814;color:#edf6ff}button,a{font:inherit}.shell{position:relative;min-height:100vh;overflow:hidden;background:radial-gradient(circle at 15% 0%,rgba(91,192,255,.22),transparent 28%),radial-gradient(circle at 85% 12%,rgba(52,211,153,.12),transparent 28%),linear-gradient(180deg,#07111f,#030814 58%,#08111d)}.ambient{position:absolute;pointer-events:none;border-radius:999px;filter:blur(28px);opacity:.38}.ambientOne{width:420px;height:420px;right:-120px;top:160px;background:#2563eb;animation:float 8s ease-in-out infinite}.ambientTwo{width:300px;height:300px;left:-90px;top:420px;background:#06b6d4;animation:float 11s ease-in-out infinite reverse}@keyframes float{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(28px,-24px,0)}}.topbar{position:sticky;top:0;z-index:10;height:76px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 5vw;background:rgba(4,12,24,.78);backdrop-filter:blur(20px);border-bottom:1px solid rgba(143,211,255,.16)}.brand{display:flex;align-items:center;gap:12px;min-width:0}.brandMark{width:40px;height:40px;border-radius:8px;display:grid;place-items:center;background:linear-gradient(135deg,#8fd3ff,#34d399);color:#06111f;box-shadow:0 0 32px rgba(143,211,255,.42)}.brand strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.brand small{display:block;color:#8aa6c1}.topbar nav{display:flex;gap:16px}.topbar nav a{color:#bfe6ff;text-decoration:none;font-weight:800;font-size:13px}.dbStatus{border:1px solid rgba(143,211,255,.24);border-radius:999px;padding:8px 10px;color:#8fd3ff;font-weight:900;font-size:12px}.dbStatus.connected{color:#34d399}.hero{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1.08fr) 390px;gap:32px;padding:72px 5vw 38px}.hero h1{max-width:980px;margin:0;font-size:clamp(44px,7vw,94px);line-height:.92;letter-spacing:0}.eyebrow{margin:0 0 12px;color:#8fd3ff;font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase}.lead{max-width:760px;color:#bdd4e8;font-size:20px;line-height:1.55}.actions{display:flex;g
```

### public/index.html
```
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>fullstack clinica odontologica funil leads, cadastro p · Preview Premium</title>
  <meta name="description" content="fullstack clinica odontologica funil leads, cadastro p, projeto premium criado pelo Agent Nexus com Supabase, preview e testes." />
  <style>
    *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,sans-serif;background:#030814;color:#eef7ff}.shell{min-height:100vh;overflow:hidden;background:radial-gradient(circle at 12% 8%,rgba(91,192,255,.24),transparent 30%),radial-gradient(circle at 88% 22%,rgba(52,211,153,.14),transparent 28%),linear-gradient(180deg,#061225,#030814 70%)}.top{position:sticky;top:0;z-index:10;height:76px;display:flex;align-items:center;justify-content:space-between;padding:0 5vw;background:rgba(4,12,24,.76);backdrop-filter:blur(18px);border-bottom:1px solid rgba(143,211,255,.16)}.brand{display:flex;align-items:center;gap:12px;font-weight:950}.mark{width:42px;height:42px;border-radius:8px;display:grid;place-items:center;background:linear-gradient(135deg,#8fd3ff,#34d399);color:#06111f;box-shadow:0 0 34px rgba(143,211,255,.45)}.status{border:1px solid rgba(143,211,255,.22);border-radius:999px;color:#8fd3ff;padding:8px 11px;font-weight:900;font-size:12px}.hero{display:grid;grid-template-columns:minmax(0,1.05fr) 390px;gap:34px;padding:74px 5vw 38px}.eyebrow{margin:0 0 12px;color:#8fd3ff;font-size:12px;font-weight:950;letter-spacing:.14em;text-transform:uppercase}.hero h1{margin:0;font-size:clamp(46px,7vw,96px);line-height:.9;letter-spacing:0}.lead{max-width:760px;color:#bad2ea;font-size:20px;line-height:1.55}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}.btn{display:inline-flex;align-items:center;justify-content:center;border-radius:8px;padding:15px 18px;font-weight:950;text-decoration:none}.primary{background:linear-gradient(135deg,#8fd3ff,#34d399);color:#06111f;box-shadow:0 20px 48px rgba(91,192,255,.25)}.ghost{border:1px solid rgba(143,211,255,.28);background:rgba(13,30,51,.68);color:#edf6ff}.agent{border:1px 
```

### api/server.js
```
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = process.env.PORT || 3333;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const publicDir = path.join(rootDir, "public");
const table = "fullstack_clinica_odontologica_funil_leads_cadas_activity";

async function supabaseInsert(payload) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { demo: true, table, payload };
  const response = await fetch(SUPABASE_URL + "/rest/v1/" + table, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      authorization: "Bearer " + SUPABASE_ANON_KEY,
      "content-type": "application/json",
      prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });
  return response.json();
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "content-type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(payload));
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".html") return "text/html; charset=utf-8";
  if (ext === ".js" || ext === ".mjs") return "text/javascript; charset=utf-8";
  if (ext === ".css") return "text/css; charset=utf-8";
  if (ext === ".json") return "application/json; charset=utf-8";
  if (ext === ".svg") return "image/svg+xml";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  return "application/octet-stream";
}

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;
  res.writeHead(200, { "content-type": contentType(filePath), "cache-control": "public, max-age=60" });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function serveFrontend(req, res) {
  const urlP
```

### supabase/schema.sql
```
-- Supabase schema for fullstack clinica odontologica funil leads, cadastro p
create extension if not exists pgcrypto;

create table if not exists public.fullstack_clinica_odontologica_funil_leads_cadas_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  name text not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.fullstack_clinica_odontologica_funil_leads_cadas_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.fullstack_clinica_odontologica_funil_leads_cadas_workspaces(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo',
  amount numeric,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fullstack_clinica_odontologica_funil_leads_cadas_activity (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.fullstack_clinica_odontologica_funil_leads_cadas_workspaces(id) on delete cascade,
  actor text not null default 'Agent Nexus',
  event text not null,
  created_at timestamptz not null default now()
);

alter table public.fullstack_clinica_odontologica_funil_leads_cadas_workspaces enable row level security;
alter table public.fullstack_clinica_odontologica_funil_leads_cadas_items enable row level security;
alter table public.fullstack_clinica_odontologica_funil_leads_cadas_activity enable row level security;

create policy "fullstack_clinica_odontologica_funil_leads_cadas_workspaces_read" on public.fullstack_clinica_odontologica_funil_leads_cadas_workspaces for select using (true);
create policy "fullstack_clinica_odontologica_funil_leads_cadas_items_read" on public.fullstack_clinica_odontologica_funil_leads_cadas_items for select using (true);
create policy "fullstack_clinica_odontologica_funil_leads_cadas_activity_read" on public.fullstack_clinica_odontologica_funil_leads_cadas_activity for select using (true);

```