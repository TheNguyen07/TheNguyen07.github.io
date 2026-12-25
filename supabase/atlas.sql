-- Run once in the Supabase SQL editor. No changes to existing application tables.
begin;
create table public.atlas_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision>=0),
  record jsonb not null check (
    jsonb_typeof(record)='object' and record ?& array['events','reset']
    and jsonb_typeof(record->'events')='object'
    and jsonb_typeof(record->'reset')='number'
  )
);
alter table public.atlas_progress enable row level security;
revoke all on public.atlas_progress from public, anon, authenticated;
grant select, insert, update on public.atlas_progress to authenticated;
create policy atlas_read on public.atlas_progress for select to authenticated
 using ((select auth.uid())=user_id);
create policy atlas_create on public.atlas_progress for insert to authenticated
 with check ((select auth.uid())=user_id);
create policy atlas_update on public.atlas_progress for update to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
