-- VisaHOBe — Neon Postgres Complete Schema
-- Run inside Neon SQL Editor after creating your project database.

create table if not exists chat_messages (
  id text primary key,
  workspace_id text not null default 'default',
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  model text,
  created_at timestamptz not null default now()
);

create table if not exists agent_workspaces (
  workspace_id text primary key default 'default',
  personalization jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists agent_tasks (
  id text primary key,
  workspace_id text not null default 'default',
  title text not null,
  details text not null default '',
  due_date text not null default '',
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists agent_skills (
  id text primary key,
  workspace_id text not null default 'default',
  name text not null,
  description text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists agent_knowledge (
  id text primary key,
  workspace_id text not null default 'default',
  title text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists drive_items (
  id text primary key,
  workspace_id text not null default 'default',
  name text not null,
  mime_type text not null,
  web_view_link text,
  modified_at timestamptz not null default now()
);

create table if not exists gbp_profiles (
  id text primary key,
  workspace_id text not null default 'default',
  location_name text not null,
  status text not null default 'connected',
  rating numeric(2,1),
  review_count integer default 0,
  updated_at timestamptz not null default now()
);

create table if not exists browser_sessions (
  id text primary key,
  workspace_id text not null default 'default',
  target_url text not null,
  status text not null default 'idle',
  handoff_active boolean not null default false,
  updated_at timestamptz not null default now()
);
