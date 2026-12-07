-- Swan Brothers Project Planner - Neon PostgreSQL schema
create extension if not exists pgcrypto;

create table if not exists public.planner_submissions (
  id uuid primary key default gen_random_uuid(),
  access_token_hash text not null unique,
  answers jsonb not null default '{}'::jsonb,
  current_section integer not null default 0,
  status text not null default 'draft' check (status in ('draft','submitted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists planner_submissions_created_at_idx
  on public.planner_submissions (created_at desc);
