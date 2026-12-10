-- Run once in the Supabase SQL editor. Uses the signed-in user's JWT, never a service key.
begin;
create table if not exists public.health_stores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
create table if not exists public.health_sync_receipts (
  user_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, batch_id)
);
alter table public.health_stores enable row level security;
alter table public.health_sync_receipts enable row level security;
create policy "Read own health store" on public.health_stores
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.health_stores from anon, authenticated;
grant select on public.health_stores to authenticated;
revoke all on public.health_sync_receipts from anon, authenticated;

-- Only this function may write. Row lock + revision prevents whole-document lost updates.
-- Receipts make retries safe even when another device has already written afterwards.
create or replace function public.save_health_store(
  expected_user_id uuid, expected_revision bigint, batch_id uuid, next_data jsonb
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_revision bigint;
begin
  if uid is null or uid is distinct from expected_user_id then raise exception 'Authentication required' using errcode = '42501'; end if;
  if expected_revision is null or expected_revision < 0 or batch_id is null then
    raise exception 'Invalid transaction' using errcode = '22023';
  end if;
  if next_data is null or jsonb_typeof(next_data) <> 'object' or
     octet_length(next_data::text) > 8000000 then
    raise exception 'Invalid health data' using errcode = '22023';
  end if;
  -- Serialize initialization and writes for the same account, including absent rows.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if exists (select 1 from public.health_sync_receipts r where r.user_id = uid and r.batch_id = save_health_store.batch_id) then
    return jsonb_build_object('status', 'applied');
  end if;
  select s.revision into current_revision from public.health_stores s where s.user_id = uid for update;
  if coalesce(current_revision, 0) <> expected_revision then
    return jsonb_build_object('status', 'conflict');
  end if;
  insert into public.health_stores (user_id, revision, data)
    values (uid, 1, next_data)
    on conflict (user_id) do update set revision = health_stores.revision + 1,
      data = excluded.data, updated_at = now();
  insert into public.health_sync_receipts (user_id, batch_id) values (uid, batch_id);
  return jsonb_build_object('status', 'applied');
end;
$$;
revoke all on function public.save_health_store(uuid, bigint, uuid, jsonb) from public, anon;
grant execute on function public.save_health_store(uuid, bigint, uuid, jsonb) to authenticated;
commit;
