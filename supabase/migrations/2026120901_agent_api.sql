-- Life OS — Personal API for AI assistants & agents (read-only v1)
-- Run in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- Lets the user mint personal access tokens. An AI/agent presents a token to the
-- `agent_api` function (callable with the public anon key) and gets back a slice
-- of that user's Life OS. Tokens are stored only as SHA-256 hashes; the plain
-- token is shown to the user once, in the app, and never stored.

-- (sha256 and gen_random_uuid are built-in on Supabase/Postgres 15 — no pgcrypto needed)

create table if not exists public.api_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  name         text not null default 'AI access',
  token_hash   text not null unique,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked      boolean not null default false
);
create index if not exists api_tokens_user_idx on public.api_tokens (user_id);

alter table public.api_tokens enable row level security;
alter table public.api_tokens force row level security;

drop policy if exists "owner reads tokens"   on public.api_tokens;
drop policy if exists "owner inserts tokens" on public.api_tokens;
drop policy if exists "owner updates tokens" on public.api_tokens;
drop policy if exists "owner deletes tokens" on public.api_tokens;
create policy "owner reads tokens"   on public.api_tokens for select to authenticated using (auth.uid() = user_id);
create policy "owner inserts tokens" on public.api_tokens for insert to authenticated with check (auth.uid() = user_id);
create policy "owner updates tokens" on public.api_tokens for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner deletes tokens" on public.api_tokens for delete to authenticated using (auth.uid() = user_id);

-- The owner's app manages tokens; signed-out visitors cannot touch the table.
revoke all on public.api_tokens from anon;
grant select, insert, update, delete on public.api_tokens to authenticated;

-- The API. Validates a personal token and returns the requested slice of the
-- owner's data. SECURITY DEFINER so it can read life_data after the token check;
-- it only ever returns data for the token's own user.
create or replace function public.agent_api(p_token text, p_scope text default 'today')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash    text := encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  v_user    uuid;
  v_data    jsonb;
  v_today   date := (now() at time zone 'utc')::date;
  v_horizon date := ((now() at time zone 'utc')::date + 7);
  v_scope   text := lower(coalesce(p_scope, 'today'));
  v_out     jsonb;
begin
  select user_id into v_user
    from api_tokens
   where token_hash = v_hash and revoked = false
   limit 1;

  if v_user is null then
    return jsonb_build_object('error', 'invalid_or_revoked_token');
  end if;

  update api_tokens set last_used_at = now() where token_hash = v_hash;

  select data into v_data from life_data where user_id = v_user;
  v_data := coalesce(v_data, '{}'::jsonb);

  if v_scope in ('all', 'everything') then
    return jsonb_build_object(
      'scope', 'all', 'date', v_today,
      'items',    coalesce(v_data->'items',    '[]'::jsonb),
      'goals',    coalesce(v_data->'goals',    '[]'::jsonb),
      'projects', coalesce(v_data->'projects', '[]'::jsonb),
      'habits',   coalesce(v_data->'habits',   '[]'::jsonb),
      'contacts', coalesce(v_data->'contacts', '[]'::jsonb),
      'planner',  coalesce(v_data->'planner',  '[]'::jsonb)
    );

  elsif v_scope in ('goals', 'habits', 'projects', 'contacts', 'items', 'planner') then
    return jsonb_build_object('scope', v_scope, 'date', v_today, v_scope, coalesce(v_data->v_scope, '[]'::jsonb));

  elsif v_scope = 'summary' then
    return jsonb_build_object(
      'scope', 'summary', 'date', v_today,
      'counts', jsonb_build_object(
        'items',    jsonb_array_length(coalesce(v_data->'items',    '[]'::jsonb)),
        'goals',    jsonb_array_length(coalesce(v_data->'goals',    '[]'::jsonb)),
        'projects', jsonb_array_length(coalesce(v_data->'projects', '[]'::jsonb)),
        'habits',   jsonb_array_length(coalesce(v_data->'habits',   '[]'::jsonb)),
        'contacts', jsonb_array_length(coalesce(v_data->'contacts', '[]'::jsonb))
      )
    );

  else
    -- 'today' / 'reminders': due + overdue across items, goals, projects, tasks; plus today's plan.
    with
    it as (
      select jsonb_build_object('kind','item','id',e->>'id','title',e->>'title','due',e->>'dueDate') j, (e->>'dueDate') d
      from jsonb_array_elements(coalesce(v_data->'items','[]'::jsonb)) e
      where coalesce(e->>'status','') not in ('done','dropped') and nullif(e->>'dueDate','') is not null
    ),
    gl as (
      select jsonb_build_object('kind','goal','id',e->>'id','title',e->>'title','due',e->>'targetDate') j, (e->>'targetDate') d
      from jsonb_array_elements(coalesce(v_data->'goals','[]'::jsonb)) e
      where coalesce(e->>'status','') = 'active' and nullif(e->>'targetDate','') is not null
    ),
    pr as (
      select jsonb_build_object('kind','project','id',e->>'id','title',e->>'title','due',e->>'dueDate') j, (e->>'dueDate') d
      from jsonb_array_elements(coalesce(v_data->'projects','[]'::jsonb)) e
      where coalesce(e->>'status','') <> 'done' and nullif(e->>'dueDate','') is not null
    ),
    tk as (
      select jsonb_build_object('kind','task','id',t->>'id','title',t->>'title','due',t->>'dueDate','project',p->>'title') j, (t->>'dueDate') d
      from jsonb_array_elements(coalesce(v_data->'projects','[]'::jsonb)) p,
           jsonb_array_elements(coalesce(p->'tasks','[]'::jsonb)) t
      where coalesce(p->>'status','') <> 'done'
        and coalesce((t->>'done')::boolean, false) = false
        and nullif(t->>'dueDate','') is not null
    ),
    allr as (select j, d from it union all select j, d from gl union all select j, d from pr union all select j, d from tk),
    pl as (
      select jsonb_build_object('id',e->>'id','title',e->>'title','date',e->>'date') j
      from jsonb_array_elements(coalesce(v_data->'planner','[]'::jsonb)) e
      where (e->>'date') = v_today::text and coalesce((e->>'done')::boolean, false) = false
    )
    select jsonb_build_object(
      'scope', 'today', 'date', v_today,
      'overdue',       coalesce((select jsonb_agg(j order by d) from allr where d < v_today::text), '[]'::jsonb),
      'due_today',     coalesce((select jsonb_agg(j) from allr where d = v_today::text), '[]'::jsonb),
      'due_soon',      coalesce((select jsonb_agg(j order by d) from allr where d > v_today::text and d <= v_horizon::text), '[]'::jsonb),
      'planner_today', coalesce((select jsonb_agg(j) from pl), '[]'::jsonb)
    ) into v_out;
    return v_out;
  end if;
end;
$$;

revoke all on function public.agent_api(text, text) from public;
grant execute on function public.agent_api(text, text) to anon, authenticated;
