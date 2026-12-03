-- "Ask about me": the owner creates a form, shares a link, and anyone (no account)
-- can answer. Only the owner can read the answers.
--
-- Visitors never touch the tables directly: they can only
--   1) read an OPEN form's public fields through ask_get_form(), and
--   2) add one response through ask_submit_response(), which checks the form is
--      open, limits sizes, and limits floods.
-- Nothing about a responder is recorded beyond what they type themselves.

create table if not exists public.ask_forms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  intro text not null default '' check (char_length(intro) <= 1000),
  owner_name text not null default '' check (char_length(owner_name) <= 80),
  questions jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array' and pg_column_size(questions) < 60000),
  name_mode text not null default 'optional' check (name_mode in ('optional', 'required', 'anonymous')),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ask_responses (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.ask_forms (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  responder_name text not null default '' check (char_length(responder_name) <= 80),
  relation text not null default '' check (char_length(relation) <= 40),
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) < 600000),
  created_at timestamptz not null default now()
);

create index if not exists ask_forms_owner_idx on public.ask_forms (owner_id, created_at desc);
create index if not exists ask_responses_form_idx on public.ask_responses (form_id, created_at desc);
create index if not exists ask_responses_owner_idx on public.ask_responses (owner_id, created_at desc);

alter table public.ask_forms enable row level security;
alter table public.ask_forms force row level security;
alter table public.ask_responses enable row level security;
alter table public.ask_responses force row level security;

revoke all on public.ask_forms from anon;
revoke all on public.ask_responses from anon;
grant select, insert, update, delete on public.ask_forms to authenticated;
grant select, delete on public.ask_responses to authenticated;

drop policy if exists "Owners manage their forms" on public.ask_forms;
create policy "Owners manage their forms" on public.ask_forms
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "Owners read their answers" on public.ask_responses;
create policy "Owners read their answers" on public.ask_responses
  for select to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "Owners delete their answers" on public.ask_responses;
create policy "Owners delete their answers" on public.ask_responses
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Public: read an open form (only what a visitor needs to see).
create or replace function public.ask_get_form(p_id uuid)
returns table (id uuid, title text, intro text, owner_name text, questions jsonb, name_mode text)
language sql stable security definer set search_path = public as $$
  select f.id, f.title, f.intro, f.owner_name, f.questions, f.name_mode
  from public.ask_forms f
  where f.id = p_id and f.is_open;
$$;

-- Public: submit one response.
create or replace function public.ask_submit_response(p_form uuid, p_name text, p_relation text, p_answers jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_form public.ask_forms%rowtype;
  v_id uuid;
  v_name text := left(btrim(coalesce(p_name, '')), 80);
begin
  select * into v_form from public.ask_forms where id = p_form and is_open;
  if not found then raise exception 'This form is closed or does not exist.' using errcode = 'P0002'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or p_answers = '{}'::jsonb then
    raise exception 'Please answer at least one question.' using errcode = '22023';
  end if;
  if octet_length(p_answers::text) >= 600000 then raise exception 'Your answers are too long (about 150,000 characters max).' using errcode = '22001'; end if;
  if v_form.name_mode = 'required' and v_name = '' then raise exception 'Please add your name.' using errcode = '22023'; end if;
  if v_form.name_mode = 'anonymous' then v_name := ''; end if;
  -- Flood guard: at most 30 answers per form per 10 minutes.
  if (select count(*) from public.ask_responses r where r.form_id = p_form and r.created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Too many answers right now. Please try again in a few minutes.' using errcode = '53400';
  end if;
  insert into public.ask_responses (form_id, owner_id, responder_name, relation, answers)
  values (p_form, v_form.owner_id, v_name, left(btrim(coalesce(p_relation, '')), 40), p_answers)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.ask_get_form(uuid) from public;
revoke all on function public.ask_submit_response(uuid, text, text, jsonb) from public;
grant execute on function public.ask_get_form(uuid) to anon, authenticated;
grant execute on function public.ask_submit_response(uuid, text, text, jsonb) to anon, authenticated;

-- Response counts for the owner's list, without downloading every answer.
create or replace function public.ask_response_counts()
returns table (form_id uuid, total bigint, latest timestamptz)
language sql stable security invoker set search_path = public as $$
  select r.form_id, count(*), max(r.created_at) from public.ask_responses r
  where r.owner_id = (select auth.uid()) group by r.form_id;
$$;
grant execute on function public.ask_response_counts() to authenticated;
