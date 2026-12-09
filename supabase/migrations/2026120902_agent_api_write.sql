-- Life OS — Personal API for AI assistants & agents (v2: read + write)
-- Run in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- Lets the user mint personal access tokens. An AI/agent presents a token to the
-- `agent_api` function (callable with the public anon key) and gets back a slice
-- of that user's Life OS — or, with p_action, adds / removes / updates things.
-- Tokens are stored only as SHA-256 hashes; the plain token is shown to the
-- user once, in the app, and never stored.
--
-- This migration replaces the v1 read-only function (agent_api(text, text))
-- with a 6-argument version. All v1 calls keep working: p_action defaults to
-- 'read', so {"p_token": t, "p_scope": "today"} behaves exactly as before.
--
-- Reads (p_action = 'read', the default):
--   {"p_token": t, "p_scope": "today"}    -> overdue / due today / due soon / planner_today
--   {"p_token": t, "p_scope": "items"}    -> the items array
--   {"p_token": t, "p_scope": "goals" | "habits" | "projects" | "contacts" | "planner"}
--   {"p_token": t, "p_scope": "all"}      -> items, goals, projects, habits, contacts, planner
--   {"p_token": t, "p_scope": "summary"}  -> counts per collection
--
-- Writes (new in v2). p_collection is one of: items, goals, projects, habits,
-- contacts, planner. Replies are {"ok": true, ...} or {"error": "<code>"}.
--   Add a thing:
--     {"p_token": t, "p_action": "add", "p_collection": "items",
--      "p_item": {"title": "Buy milk", "dueDate": "2026-12-10"}}
--     -> {"ok": true, "action": "add", "collection": "items",
--         "item": {"id": "...", "title": "Buy milk", "status": "next",
--                  "dueDate": "2026-12-10", "createdAt": "..."}, "count": 42}
--     The server fills in id (12 hex chars) and createdAt when missing, and a
--     default status ("next" for items, "active" for goals/projects).
--   Remove a thing:
--     {"p_token": t, "p_action": "remove", "p_collection": "items", "p_id": "<id>"}
--     -> {"ok": true, "action": "remove", "collection": "items", "removed": true, "id": "<id>", "count": 41}
--   Update a thing (shallow merge of the given fields; id and createdAt are kept):
--     {"p_token": t, "p_action": "update", "p_collection": "items", "p_id": "<id>",
--      "p_item": {"title": "Buy oat milk", "priority": 1}}
--   Mark a thing done (sets status "done" and completedAt; planner entries also get done=true):
--     {"p_token": t, "p_action": "complete", "p_collection": "items", "p_id": "<id>"}
--   Add a task inside a project (p_id is the project id):
--     {"p_token": t, "p_action": "add_task", "p_id": "<project id>",
--      "p_item": {"title": "Order parts", "dueDate": "2026-12-12"}}
--   Remove a task from a project (p_id is the project id):
--     {"p_token": t, "p_action": "remove_task", "p_id": "<project id>",
--      "p_item": {"id": "<task id>"}}
--
-- The function only ever touches the token owner's own life_data row, and only
-- the whitelisted collection keys. Bad input returns {"error": "..."} instead
-- of raising, so agents get a readable code: invalid_or_revoked_token,
-- unknown_action, invalid_collection, item_must_be_object, missing_title,
-- missing_id, not_found.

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

-- Replace the v1 read-only function with the v2 read+write version.
-- (Dropping first avoids two agent_api overloads confusing PostgREST; the
-- whole script runs in one transaction, so a failure here rolls everything back.)
drop function if exists public.agent_api(text, text);

create or replace function public.agent_api(
  p_token text,
  p_scope text default 'today',
  p_action text default 'read',
  p_collection text default null,
  p_item jsonb default null,
  p_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash     text := encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  v_user     uuid;
  v_data     jsonb;
  v_has_row  boolean := false;
  v_today    date := (now() at time zone 'utc')::date;
  v_horizon  date := ((now() at time zone 'utc')::date + 7);
  v_now      text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_scope    text := lower(coalesce(p_scope, 'today'));
  v_action   text := lower(coalesce(p_action, 'read'));
  v_coll     text := lower(coalesce(p_collection, ''));
  v_out      jsonb;
  v_new      jsonb;
  v_arr      jsonb;
  v_item     jsonb;
  v_patch    jsonb;
  v_found    boolean := false;
  v_new_id   text;
  v_task_id  text;
  v_tasks    jsonb;
begin
  -- Token check (same as v1).
  select user_id into v_user
    from api_tokens
   where token_hash = v_hash and revoked = false
   limit 1;

  if v_user is null then
    return jsonb_build_object('error', 'invalid_or_revoked_token');
  end if;

  update api_tokens set last_used_at = now() where token_hash = v_hash;

  select data into v_data from life_data where user_id = v_user;
  v_has_row := found;
  v_data := coalesce(v_data, '{}'::jsonb);

  -- ================= WRITE ACTIONS (new in v2) =================
  if v_action <> 'read' then

    if v_action not in ('add', 'remove', 'update', 'complete', 'add_task', 'remove_task') then
      return jsonb_build_object('error', 'unknown_action');
    end if;

    -- ---- Tasks nested inside a project (p_id = project id) ----
    if v_action in ('add_task', 'remove_task') then
      if p_id is null or p_id = '' then
        return jsonb_build_object('error', 'missing_id');
      end if;

      select exists(
        select 1 from jsonb_array_elements(coalesce(v_data->'projects', '[]'::jsonb)) p
        where p->>'id' = p_id
      ) into v_found;
      if not v_found then
        return jsonb_build_object('error', 'not_found');
      end if;

      if v_action = 'add_task' then
        if p_item is null or jsonb_typeof(p_item) <> 'object' then
          return jsonb_build_object('error', 'item_must_be_object');
        end if;
        if coalesce(p_item->>'title', '') = '' then
          return jsonb_build_object('error', 'missing_title');
        end if;

        v_new_id := coalesce(nullif(p_item->>'id', ''), substr(md5(gen_random_uuid()::text), 1, 12));
        v_item := p_item || jsonb_build_object('id', v_new_id, 'createdAt', v_now);

        select coalesce(jsonb_agg(
          case when p->>'id' = p_id
               then jsonb_set(p, '{tasks}', coalesce(p->'tasks', '[]'::jsonb) || v_item)
               else p end
        ), '[]'::jsonb)
          into v_arr
          from jsonb_array_elements(coalesce(v_data->'projects', '[]'::jsonb)) p;

        v_new := jsonb_set(v_data, '{projects}', v_arr);

        if v_has_row then
          update life_data set data = v_new where user_id = v_user;
        else
          insert into life_data (user_id, data) values (v_user, v_new);
        end if;

        return jsonb_build_object('ok', true, 'action', 'add_task', 'project_id', p_id, 'task', v_item);
      else -- remove_task: p_item carries the task id, {"id": "<task id>"}
        if p_item is null or jsonb_typeof(p_item) <> 'object' or coalesce(p_item->>'id', '') = '' then
          return jsonb_build_object('error', 'missing_id');
        end if;
        v_task_id := p_item->>'id';

        select exists(
          select 1
            from jsonb_array_elements(coalesce(v_data->'projects', '[]'::jsonb)) p,
                 jsonb_array_elements(coalesce(p->'tasks', '[]'::jsonb)) t
           where p->>'id' = p_id and t->>'id' = v_task_id
        ) into v_found;
        if not v_found then
          return jsonb_build_object('error', 'not_found');
        end if;

        -- Two simple steps (no correlated subquery): first the target
        -- project's tasks without the removed one, then rebuild projects.
        select coalesce(jsonb_agg(t), '[]'::jsonb)
          into v_tasks
          from jsonb_array_elements(coalesce(v_data->'projects', '[]'::jsonb)) p,
               jsonb_array_elements(coalesce(p->'tasks', '[]'::jsonb)) t
         where p->>'id' = p_id and t->>'id' <> v_task_id;

        select coalesce(jsonb_agg(
          case when p->>'id' = p_id
               then jsonb_set(p, '{tasks}', v_tasks)
               else p end
        ), '[]'::jsonb)
          into v_arr
          from jsonb_array_elements(coalesce(v_data->'projects', '[]'::jsonb)) p;

        v_new := jsonb_set(v_data, '{projects}', v_arr);

        if v_has_row then
          update life_data set data = v_new where user_id = v_user;
        else
          insert into life_data (user_id, data) values (v_user, v_new);
        end if;

        return jsonb_build_object('ok', true, 'action', 'remove_task', 'project_id', p_id, 'task_id', v_task_id);
      end if;
    end if;

    -- ---- Top-level collections ----
    if v_coll not in ('items', 'goals', 'projects', 'habits', 'contacts', 'planner') then
      return jsonb_build_object('error', 'invalid_collection');
    end if;

    if v_action = 'add' then
      if p_item is null or jsonb_typeof(p_item) <> 'object' then
        return jsonb_build_object('error', 'item_must_be_object');
      end if;
      if coalesce(p_item->>'title', '') = '' then
        return jsonb_build_object('error', 'missing_title');
      end if;

      v_new_id := coalesce(nullif(p_item->>'id', ''), substr(md5(gen_random_uuid()::text), 1, 12));
      -- If the caller-supplied id already exists, mint a fresh one instead.
      select exists(
        select 1 from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e
        where e->>'id' = v_new_id
      ) into v_found;
      if v_found then
        v_new_id := substr(md5(gen_random_uuid()::text), 1, 12);
      end if;

      v_item := p_item || jsonb_build_object('id', v_new_id, 'createdAt', v_now);
      if v_coll = 'items' and coalesce(p_item->>'status', '') = '' then
        v_item := v_item || '{"status": "next"}'::jsonb;
      elsif v_coll in ('goals', 'projects') and coalesce(p_item->>'status', '') = '' then
        v_item := v_item || '{"status": "active"}'::jsonb;
      end if;

      v_arr := coalesce(v_data->v_coll, '[]'::jsonb) || v_item;
      v_new := jsonb_set(v_data, array[v_coll], v_arr);

      if v_has_row then
        update life_data set data = v_new where user_id = v_user;
      else
        insert into life_data (user_id, data) values (v_user, v_new);
      end if;

      return jsonb_build_object('ok', true, 'action', 'add', 'collection', v_coll, 'item', v_item, 'count', jsonb_array_length(v_arr));

    elsif v_action = 'remove' then
      if p_id is null or p_id = '' then
        return jsonb_build_object('error', 'missing_id');
      end if;

      select exists(
        select 1 from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e
        where e->>'id' = p_id
      ) into v_found;
      if not v_found then
        return jsonb_build_object('error', 'not_found');
      end if;

      select coalesce(jsonb_agg(e), '[]'::jsonb)
        into v_arr
        from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e
       where e->>'id' <> p_id;

      v_new := jsonb_set(v_data, array[v_coll], v_arr);

      if v_has_row then
        update life_data set data = v_new where user_id = v_user;
      else
        insert into life_data (user_id, data) values (v_user, v_new);
      end if;

      return jsonb_build_object('ok', true, 'action', 'remove', 'collection', v_coll, 'removed', true, 'id', p_id, 'count', jsonb_array_length(v_arr));

    elsif v_action = 'update' then
      if p_id is null or p_id = '' then
        return jsonb_build_object('error', 'missing_id');
      end if;
      if p_item is null or jsonb_typeof(p_item) <> 'object' then
        return jsonb_build_object('error', 'item_must_be_object');
      end if;

      select exists(
        select 1 from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e
        where e->>'id' = p_id
      ) into v_found;
      if not v_found then
        return jsonb_build_object('error', 'not_found');
      end if;

      -- Shallow merge; the id and createdAt are never overwritten.
      v_patch := (p_item - 'id') - 'createdAt';

      select coalesce(jsonb_agg(
        case when e->>'id' = p_id
             then e || v_patch || jsonb_build_object('updatedAt', v_now)
             else e end
      ), '[]'::jsonb)
        into v_arr
        from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e;

      v_new := jsonb_set(v_data, array[v_coll], v_arr);

      if v_has_row then
        update life_data set data = v_new where user_id = v_user;
      else
        insert into life_data (user_id, data) values (v_user, v_new);
      end if;

      select e into v_item
        from jsonb_array_elements(v_arr) e
       where e->>'id' = p_id
       limit 1;

      return jsonb_build_object('ok', true, 'action', 'update', 'collection', v_coll, 'item', v_item, 'count', jsonb_array_length(v_arr));

    elsif v_action = 'complete' then
      if p_id is null or p_id = '' then
        return jsonb_build_object('error', 'missing_id');
      end if;

      select exists(
        select 1 from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e
        where e->>'id' = p_id
      ) into v_found;
      if not v_found then
        return jsonb_build_object('error', 'not_found');
      end if;

      v_patch := jsonb_build_object('status', 'done', 'completedAt', v_now);
      if v_coll = 'planner' then
        v_patch := v_patch || '{"done": true}'::jsonb;
      end if;

      select coalesce(jsonb_agg(
        case when e->>'id' = p_id
             then e || v_patch || jsonb_build_object('updatedAt', v_now)
             else e end
      ), '[]'::jsonb)
        into v_arr
        from jsonb_array_elements(coalesce(v_data->v_coll, '[]'::jsonb)) e;

      v_new := jsonb_set(v_data, array[v_coll], v_arr);

      if v_has_row then
        update life_data set data = v_new where user_id = v_user;
      else
        insert into life_data (user_id, data) values (v_user, v_new);
      end if;

      select e into v_item
        from jsonb_array_elements(v_arr) e
       where e->>'id' = p_id
       limit 1;

      return jsonb_build_object('ok', true, 'action', 'complete', 'collection', v_coll, 'item', v_item, 'count', jsonb_array_length(v_arr));
    end if;
  end if;

  -- ================= READS (unchanged from v1) =================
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

revoke all on function public.agent_api(text, text, text, text, jsonb, text) from public;
grant execute on function public.agent_api(text, text, text, text, jsonb, text) to anon, authenticated;
