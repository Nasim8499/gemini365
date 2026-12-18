-- VisaHOBe File Editor — Supabase Cloud Sync & Auth Schema
-- Run this in Supabase SQL Editor when enabling multi-device real-time sync.

create table if not exists public.agent_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  personalization jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  details text not null default '' check (char_length(details) <= 1000),
  due_date text not null default '',
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) <= 60),
  description text not null check (char_length(description) <= 400),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_knowledge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 100),
  content text not null check (char_length(content) <= 5000),
  created_at timestamptz not null default now()
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  doc_name text not null,
  storage_path text not null,
  page_count integer not null default 1,
  edited_region_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.agent_workspaces enable row level security;
alter table public.agent_tasks enable row level security;
alter table public.agent_skills enable row level security;
alter table public.agent_knowledge enable row level security;
alter table public.document_versions enable row level security;

create policy "owner_workspaces" on public.agent_workspaces for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_tasks" on public.agent_tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_skills" on public.agent_skills for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_knowledge" on public.agent_knowledge for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_versions" on public.document_versions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
