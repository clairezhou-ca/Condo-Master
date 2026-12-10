-- SixScale Downtown Toronto Housing Quantifier
-- Run this snippet in your Supabase SQL Editor (Project: ipykuindtsvoxbqxwlck)

create table if not exists public.housing_profiles (
  id text primary key,
  name text not null,
  persona_id text not null,
  housing_mode text not null check (housing_mode in ('rent', 'buy')),
  housing_style text not null check (housing_style in ('all', 'condo', 'character', 'mixed')),
  max_budget integer not null,
  weights jsonb not null,
  cultural_circles jsonb not null default '[]'::jsonb,
  compare_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.neighborhood_shortlist (
  neighborhood_id text primary key,
  note text not null default '',
  saved_at timestamptz not null default now()
);

alter table public.housing_profiles enable row level security;
alter table public.neighborhood_shortlist enable row level security;

drop policy if exists "Public read and write housing_profiles" on public.housing_profiles;
create policy "Public read and write housing_profiles"
  on public.housing_profiles
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Public read and write neighborhood_shortlist" on public.neighborhood_shortlist;
create policy "Public read and write neighborhood_shortlist"
  on public.neighborhood_shortlist
  for all
  to anon, authenticated
  using (true)
  with check (true);
