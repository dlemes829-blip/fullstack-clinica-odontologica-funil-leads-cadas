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


## Nexus improvement 2026-06-05T19:17:39.074Z

Eleve o visual para nivel SaaS premium 2026, adicione microinteracoes, CTA claro e mantenha os testes passando.

Files reviewed: README.md, package.json, src/App.jsx, src/styles.css, public/index.html, api/server.js, supabase/schema.sql.
