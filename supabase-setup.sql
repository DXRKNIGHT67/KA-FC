-- KA FC Supabase setup
-- Run this entire file once in Supabase → SQL Editor → New query.

create extension if not exists pgcrypto;

create table if not exists public.tryouts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  tryout_date date not null,
  tryout_time time not null,
  notes text check (notes is null or char_length(notes) <= 300),
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  discord text not null check (char_length(discord) between 1 and 60),
  social text check (social is null or char_length(social) <= 180),
  rating integer not null check (rating between 1 and 100),
  status text not null default 'Pending'
    check (status in ('Pending', 'Accepted', 'Rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  role text not null check (char_length(role) between 1 and 80),
  photo_url text,
  photo_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.tryouts enable row level security;
alter table public.applications enable row level security;
alter table public.team_members enable row level security;

-- Remove old policies safely if this file is run again.
drop policy if exists "Public can view tryouts" on public.tryouts;
drop policy if exists "Owners can manage tryouts" on public.tryouts;
drop policy if exists "Public can submit applications" on public.applications;
drop policy if exists "Owners can view applications" on public.applications;
drop policy if exists "Owners can update applications" on public.applications;
drop policy if exists "Owners can delete applications" on public.applications;
drop policy if exists "Public can view team" on public.team_members;
drop policy if exists "Owners can manage team" on public.team_members;

create policy "Public can view tryouts"
on public.tryouts
for select
to anon, authenticated
using (true);

create policy "Owners can manage tryouts"
on public.tryouts
for all
to authenticated
using (true)
with check (true);

create policy "Public can submit applications"
on public.applications
for insert
to anon
with check (
  status = 'Pending'
  and rating between 1 and 100
);

create policy "Owners can view applications"
on public.applications
for select
to authenticated
using (true);

create policy "Owners can update applications"
on public.applications
for update
to authenticated
using (true)
with check (true);

create policy "Owners can delete applications"
on public.applications
for delete
to authenticated
using (true);

create policy "Public can view team"
on public.team_members
for select
to anon, authenticated
using (true);

create policy "Owners can manage team"
on public.team_members
for all
to authenticated
using (true)
with check (true);

-- Create a public bucket for team photos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'team-photos',
  'team-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owners can upload team photos" on storage.objects;
drop policy if exists "Owners can update team photos" on storage.objects;
drop policy if exists "Owners can delete team photos" on storage.objects;

create policy "Owners can upload team photos"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'team-photos');

create policy "Owners can update team photos"
on storage.objects
for update
to authenticated
using (bucket_id = 'team-photos')
with check (bucket_id = 'team-photos');

create policy "Owners can delete team photos"
on storage.objects
for delete
to authenticated
using (bucket_id = 'team-photos');

-- Starter owner cards.
insert into public.team_members (name, role, sort_order)
select 'Kaan', 'Owner', 1
where not exists (select 1 from public.team_members where name = 'Kaan');

insert into public.team_members (name, role, sort_order)
select 'tyrique', 'Owner', 2
where not exists (select 1 from public.team_members where name = 'tyrique');

insert into public.team_members (name, role, sort_order)
select 'DXRKN!GHT', 'Owner', 3
where not exists (select 1 from public.team_members where name = 'DXRKN!GHT');
