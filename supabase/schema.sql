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
