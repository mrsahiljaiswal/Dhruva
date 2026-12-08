-- Dhruva Courses
-- Run this once in the Supabase SQL editor.
--
-- Then:
-- 1. Authentication → Sign In / Providers → Email: turn off "Allow new users to sign up".
-- 2. Authentication → Users → Add user, for yourself and each student.
-- 3. Promote yourself:
--      update public.profiles set role = 'admin' where email = 'you@example.com';
-- 4. Authentication → URL configuration: add http://localhost:5174/reset-password
--    and your deployed /reset-password URL.
-- 5. Copy the project URL and anon key into courses/.env (see courses/.env.example).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

drop table if exists public.submissions cascade;

create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_key text not null check (char_length(item_key) between 1 and 240),
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  updated_at timestamptz not null default now(),
  constraint progress_one_per_item unique (user_id, item_key)
);

create index if not exists progress_user_id_idx on public.progress (user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'student'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, email, full_name)
select
  id,
  coalesce(email, ''),
  coalesce(raw_user_meta_data ->> 'full_name', split_part(coalesce(email, 'student'), '@', 1))
from auth.users
on conflict (id) do nothing;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch
  before update on public.progress
  for each row execute function public.touch_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.progress enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists progress_select on public.progress;
create policy progress_select on public.progress
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists progress_insert on public.progress;
create policy progress_insert on public.progress
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists progress_update on public.progress;
create policy progress_update on public.progress
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select on table public.profiles to authenticated;
grant select, insert, update on table public.progress to authenticated;
grant execute on function public.is_admin() to authenticated;

-- Track assignment, admin notes, private topic notes, and catalog edits.
-- Safe to run again on a database that already has the tables above.

alter table public.profiles add column if not exists assigned_track text;

alter table public.profiles drop constraint if exists profiles_track_slug;
alter table public.profiles
  add constraint profiles_track_slug
  check (assigned_track is null or assigned_track ~ '^[a-z0-9-]{1,40}$');

create or replace function public.assign_track(student_id uuid, track text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  if track is not null and track !~ '^[a-z0-9-]{1,40}$' then
    raise exception 'unknown track';
  end if;
  update public.profiles
  set assigned_track = track
  where id = student_id
    and role = 'student';
  if not found then
    raise exception 'student not found';
  end if;
end;
$$;

grant execute on function public.assign_track(uuid, text) to authenticated;

create table if not exists public.student_notes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  updated_at timestamptz not null default now()
);

create table if not exists public.topic_notes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  topic_key text not null check (char_length(topic_key) between 1 and 160),
  body text not null check (char_length(body) between 1 and 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_key)
);

create table if not exists public.catalog_items (
  item_key text primary key check (char_length(item_key) between 1 and 240),
  cohort_slug text not null check (cohort_slug ~ '^[a-z0-9-]{1,40}$'),
  topic_slug text not null check (topic_slug ~ '^[a-z0-9-]{1,80}$'),
  kind text not null check (kind in ('video', 'article', 'question')),
  slug text not null check (slug ~ '^[a-z0-9-]{1,60}$'),
  title text not null check (char_length(title) between 1 and 180),
  url text not null default '' check (char_length(url) <= 2000),
  source text not null default '' check (char_length(source) <= 80),
  hidden boolean not null default false,
  minutes integer check (minutes is null or minutes between 1 and 600),
  difficulty text check (difficulty is null or difficulty in ('easy', 'medium', 'hard')),
  custom boolean not null default false,
  updated_at timestamptz not null default now()
);

drop trigger if exists student_notes_touch on public.student_notes;
create trigger student_notes_touch
  before update on public.student_notes
  for each row execute function public.touch_updated_at();

drop trigger if exists topic_notes_touch on public.topic_notes;
create trigger topic_notes_touch
  before update on public.topic_notes
  for each row execute function public.touch_updated_at();

drop trigger if exists catalog_items_touch on public.catalog_items;
create trigger catalog_items_touch
  before update on public.catalog_items
  for each row execute function public.touch_updated_at();

alter table public.student_notes enable row level security;
alter table public.topic_notes enable row level security;
alter table public.catalog_items enable row level security;

drop policy if exists student_notes_admin on public.student_notes;
create policy student_notes_admin on public.student_notes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists topic_notes_owner on public.topic_notes;
create policy topic_notes_owner on public.topic_notes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists catalog_read on public.catalog_items;
create policy catalog_read on public.catalog_items
  for select to authenticated
  using (true);

drop policy if exists catalog_write on public.catalog_items;
create policy catalog_write on public.catalog_items
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on table public.student_notes to authenticated;
grant select, insert, update, delete on table public.topic_notes to authenticated;
grant select, insert, update, delete on table public.catalog_items to authenticated;

-- Creating a student does not send email. The admin copies an invite link.
-- Deploy once from the courses folder:
--   supabase functions deploy invite-student
--   supabase functions deploy accept-invite
--   supabase functions deploy coding-stats

-- Student profile, first-login password, and whether they have signed in.
-- Safe to run again.

alter table public.profiles add column if not exists birthday date;
alter table public.profiles add column if not exists linkedin_url text;
alter table public.profiles add column if not exists leetcode_url text;
alter table public.profiles add column if not exists gfg_url text;
alter table public.profiles add column if not exists hackerrank_url text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists must_change_password boolean not null default false;
alter table public.profiles add column if not exists has_signed_in boolean not null default false;
alter table public.profiles add column if not exists leetcode_solved integer;
alter table public.profiles add column if not exists gfg_solved integer;
alter table public.profiles add column if not exists hackerrank_solved integer;
alter table public.profiles add column if not exists stats_checked_at timestamptz;

alter table public.profiles drop constraint if exists profiles_birthday;
alter table public.profiles
  add constraint profiles_birthday
  check (birthday is null or (birthday <= current_date and birthday >= date '1940-01-01'));

alter table public.profiles drop constraint if exists profiles_link_urls;
alter table public.profiles
  add constraint profiles_link_urls
  check (
    (linkedin_url is null or (char_length(linkedin_url) between 12 and 500 and linkedin_url like 'https://%'))
    and (leetcode_url is null or (char_length(leetcode_url) between 12 and 500 and leetcode_url like 'https://%'))
    and (gfg_url is null or (char_length(gfg_url) between 12 and 500 and gfg_url like 'https://%'))
    and (hackerrank_url is null or (char_length(hackerrank_url) between 12 and 500 and hackerrank_url like 'https://%'))
    and (avatar_url is null or char_length(avatar_url) between 8 and 2000)
  );

alter table public.profiles drop constraint if exists profiles_solved_counts;
alter table public.profiles
  add constraint profiles_solved_counts
  check (
    (leetcode_solved is null or leetcode_solved >= 0)
    and (gfg_solved is null or gfg_solved >= 0)
    and (hackerrank_solved is null or hackerrank_solved >= 0)
  );

update public.profiles as profile
set has_signed_in = true
from auth.users as account
where profile.id = account.id
  and account.last_sign_in_at is not null
  and profile.has_signed_in = false;

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

grant update (
  full_name,
  birthday,
  linkedin_url,
  leetcode_url,
  gfg_url,
  hackerrank_url,
  avatar_url
) on table public.profiles to authenticated;

create or replace function public.mark_signed_in()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set has_signed_in = true
  where id = auth.uid()
    and has_signed_in = false;
end;
$$;

create or replace function public.clear_password_prompt()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set must_change_password = false
  where id = auth.uid();
end;
$$;

grant execute on function public.mark_signed_in() to authenticated;
grant execute on function public.clear_password_prompt() to authenticated;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects
  for select to public
  using (bucket_id = 'avatars');

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_delete on storage.objects;
create policy avatars_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- A student picks C++, Java, or Python for Cohort 1. Safe to run again.

create or replace function public.choose_language(track text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'sign in';
  end if;
  if track is null or track !~ '^(cpp|java|python)$' then
    raise exception 'unknown language';
  end if;
  update public.profiles
  set assigned_track = track
  where id = auth.uid()
    and role = 'student';
  if not found then
    raise exception 'student not found';
  end if;
end;
$$;

grant execute on function public.choose_language(text) to authenticated;

-- Invite links are created by the invite-student function (service role).
-- Students open /join/<token> and choose a password. No email is sent.
-- Safe to run again.

create table if not exists public.student_invites (
  token text primary key check (char_length(token) between 20 and 80),
  user_id uuid not null references public.profiles (id) on delete cascade,
  email text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists student_invites_user_idx on public.student_invites (user_id);

alter table public.student_invites enable row level security;
