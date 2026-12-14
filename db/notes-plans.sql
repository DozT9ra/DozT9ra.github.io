-- 9raSmart - pay schema notes (accounts, plans, languages)
-- Project: gcsopaaztaksghkaoqvm, Supabase, schema pay.
-- These changes were applied by hand in the Supabase SQL editor (dashboard), not by a
-- migration runner. This file is the record: what was applied, when, and the exact SQL,
-- so nobody has to open the SQL editor to find out what the schema is.

-- ============================================================================
-- 2026-12-14 ~10:20 UTC - pay.accounts.plan (text, no default)
--    The plan of a pupil account. Accounts created before this column have plan = NULL.
ALTER TABLE pay.accounts ADD COLUMN IF NOT EXISTS plan text;

-- ============================================================================
-- 2026-12-14 17:37 UTC - first pass
--    admin_list_accounts() returns plan.
--    Dropped the 5-argument admin_create_account overload (it created planless accounts).
--    admin_set_plan(p_account, p_plan, p_languages) writes the plan and the 'languages'
--    entitlement key in one transaction, with copper 0 / silver at most 1 / gold at most 2.
--    Languages at that point were only the access switch 'languages' in pay.entitlements.
-- 1) admin_list_accounts : return plan
CREATE OR REPLACE FUNCTION pay.admin_list_accounts()
RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pay' AS $function$
begin
  if not pay.is_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  return (
    select json_build_object('ok', true, 'accounts', coalesce(json_agg(json_build_object(
      'id', a.id, 'email', a.email, 'username', a.username, 'role', a.role, 'label', a.label,
      'status', a.status, 'created_at', a.created_at, 'subject', a.subject, 'plan', a.plan,
      'has_session', exists(select 1 from pay.sessions s where s.account_id = a.id and s.revoked_at is null),
      'lessons', (select coalesce(json_agg(e.lesson_id), '[]'::json) from pay.entitlements e where e.account_id = a.id)
    ) order by a.created_at desc), '[]'::json))
    from pay.accounts a
  );
end $function$;

-- 2) drop the 5-argument admin_create_account overload (it creates planless accounts)
DROP FUNCTION IF EXISTS pay.admin_create_account(text, text, text, text, text);

-- 3) admin_set_plan(p_account, p_plan, p_languages) : plan + languages entitlement in one transaction
DROP FUNCTION IF EXISTS pay.admin_set_plan(uuid, text);
CREATE OR REPLACE FUNCTION pay.admin_set_plan(p_account uuid, p_plan text, p_languages text[] DEFAULT NULL)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pay' AS $function$
declare
  v_plan text;
  v_role text;
  v_langs text[];
  v_n int;
begin
  if not pay.is_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  v_plan := nullif(btrim(coalesce(p_plan, '')), '');
  select role into v_role from pay.accounts where id = p_account;
  if v_role is null then return json_build_object('ok', false, 'error', 'not_found'); end if;
  if v_role <> 'pupil' then return json_build_object('ok', false, 'error', 'not_pupil'); end if;
  if v_plan is null or v_plan not in ('copper', 'silver', 'gold') then
    return json_build_object('ok', false, 'error', 'bad_plan');
  end if;
  select coalesce(array_agg(distinct btrim(x)), '{}'::text[]) into v_langs
    from unnest(coalesce(p_languages, '{}'::text[])) x
    where btrim(coalesce(x, '')) <> '';
  v_n := coalesce(array_length(v_langs, 1), 0);
  if v_plan = 'copper' and v_n <> 0 then return json_build_object('ok', false, 'error', 'plan_allows_no_language', 'max', 0); end if;
  if v_plan = 'silver' and v_n > 1 then return json_build_object('ok', false, 'error', 'plan_allows_one_language', 'max', 1); end if;
  if v_plan = 'gold'   and v_n > 2 then return json_build_object('ok', false, 'error', 'plan_allows_two_languages', 'max', 2); end if;
  update pay.accounts set plan = v_plan where id = p_account;
  delete from pay.entitlements where account_id = p_account and lesson_id = 'languages';
  if v_n > 0 then
    insert into pay.entitlements (account_id, lesson_id) values (p_account, 'languages') on conflict do nothing;
  end if;
  return json_build_object('ok', true, 'plan', v_plan, 'languages', to_json(v_langs), 'languages_entitlement', v_n > 0);
end $function$;
-- ============================================================================
-- 2026-12-14 17:45 UTC - second pass: the chosen languages are now recorded
--    The admin picks one or two specific languages in the form; until this pass the
--    database only learned that the pupil had "languages" at all.
--    Added pay.accounts.languages text[] (default null).
--    New helper pay.clean_languages(p_languages text[], p_plan text): trims, maps
--    anglais/english->en, francais/french->fr, espagnol/spanish->es, allemand/german->de,
--    drops duplicates and empties, rejects anything outside en/fr/es/de with
--    'bad_language', and enforces the plan ceiling before anything is written.
--    admin_create_account is now a single 7-argument function ending in p_languages
--    (the 6-argument one is dropped, no second overload). It writes the plan, the
--    languages column and the 'languages' entitlement key.
--    admin_set_plan writes plan + languages column + entitlement key in one transaction.
--    admin_list_accounts returns languages next to plan and subject.
--
-- Known languages the site teaches, from the pupil page's own LANGS map:
--   en = English, fr = Francais, es = Espanol, de = Deutsch.
-- Plan ceilings: copper 0 languages, silver at most 1, gold at most 2.
-- The 'languages' entitlement key remains the access switch; the column records the choice.

-- A) column
ALTER TABLE pay.accounts ADD COLUMN IF NOT EXISTS languages text[];

-- B) helper: normalise + validate a language choice against a plan
CREATE OR REPLACE FUNCTION pay.clean_languages(p_languages text[], p_plan text)
RETURNS json LANGUAGE plpgsql IMMUTABLE AS $function$
declare v_out text[] := '{}'::text[]; v_x text; v_n int;
begin
  if p_languages is null then return json_build_object('ok', true, 'languages', null); end if;
  foreach v_x in array p_languages loop
    v_x := lower(btrim(coalesce(v_x, '')));
    v_x := case v_x
      when 'anglais' then 'en' when 'english' then 'en'
      when 'francais' then 'fr' when 'français' then 'fr' when 'french' then 'fr'
      when 'espagnol' then 'es' when 'spanish' then 'es'
      when 'allemand' then 'de' when 'german' then 'de'
      else v_x end;
    if v_x = '' then continue; end if;
    if v_x not in ('en','fr','es','de') then
      return json_build_object('ok', false, 'error', 'bad_language', 'value', v_x);
    end if;
    if not (v_x = any(v_out)) then v_out := v_out || v_x; end if;
  end loop;
  v_n := coalesce(array_length(v_out, 1), 0);
  if v_n = 0 then v_out := null; end if;
  if p_plan = 'copper' and v_n > 0 then return json_build_object('ok', false, 'error', 'plan_allows_no_language', 'max', 0); end if;
  if p_plan = 'silver' and v_n > 1 then return json_build_object('ok', false, 'error', 'plan_allows_one_language', 'max', 1); end if;
  if p_plan = 'gold'   and v_n > 2 then return json_build_object('ok', false, 'error', 'plan_allows_two_languages', 'max', 2); end if;
  return json_build_object('ok', true, 'languages', v_out, 'count', v_n);
end $function$;

-- C) drop the 6-argument create, put a single 7-argument one in its place
DROP FUNCTION IF EXISTS pay.admin_create_account(text, text, text, text, text, text);
CREATE OR REPLACE FUNCTION pay.admin_create_account(
  p_email text, p_role text, p_label text DEFAULT NULL::text, p_username text DEFAULT NULL::text,
  p_subject text DEFAULT NULL::text, p_plan text DEFAULT NULL::text, p_languages text[] DEFAULT NULL::text[])
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pay', 'extensions' AS $function$
declare v_id uuid; v_code text; v_u text; v_base text; i int := 1; v_subj text; v_plan text; v_res json; v_langs text[]; v_n int;
begin
  if not pay.is_admin() then return json_build_object('ok',false,'error','not_admin'); end if;
  if p_role not in ('pupil','teacher') then return json_build_object('ok',false,'error','bad_role'); end if;
  if p_email is null or btrim(p_email) = '' then return json_build_object('ok',false,'error','bad_email'); end if;
  v_subj := nullif(btrim(coalesce(p_subject,'')),'');
  v_plan := nullif(btrim(coalesce(p_plan,'')),'');
  if p_role = 'teacher' and v_subj is null then return json_build_object('ok',false,'error','no_subject'); end if;
  if p_role = 'pupil' and (v_plan is null or v_plan not in ('copper','silver','gold')) then return json_build_object('ok',false,'error','bad_plan'); end if;
  if p_role = 'pupil' then
    v_res := pay.clean_languages(p_languages, v_plan);
    if not (v_res->>'ok')::boolean then
      return json_build_object('ok',false,'error', v_res->>'error', 'max', v_res->'max', 'value', v_res->>'value');
    end if;
    if json_typeof(v_res->'languages') <> 'null' then
      v_langs := array(select json_array_elements_text(v_res->'languages'));
    end if;
  end if;
  v_n := coalesce(array_length(v_langs, 1), 0);
  if p_username is not null and btrim(p_username) <> '' then
    v_u := btrim(p_username);
    if not pay.username_ok(v_u) then return json_build_object('ok',false,'error','bad_username'); end if;
    if exists(select 1 from pay.accounts where lower(username) = lower(v_u)) then return json_build_object('ok',false,'error','username_taken'); end if;
  else
    v_base := pay.derive_username(p_email);
    v_u := v_base;
    while exists(select 1 from pay.accounts where lower(username) = lower(v_u)) loop
      i := i + 1;
      v_u := substr(v_base,1,32-length(i::text)) || i::text;
    end loop;
  end if;
  insert into pay.accounts (email, role, label, username, subject, plan, languages)
  values (lower(btrim(p_email)), p_role, nullif(btrim(p_label),''), v_u, v_subj,
          case when p_role = 'pupil' then v_plan else null end,
          case when p_role = 'pupil' then v_langs else null end)
  returning id into v_id;
  if v_n > 0 then
    insert into pay.entitlements (account_id, lesson_id) values (v_id, 'languages') on conflict do nothing;
  end if;
  v_code := pay.new_code();
  insert into pay.codes (account_id, code_hash) values (v_id, encode(extensions.digest(v_code,'sha256'),'hex'));
  insert into pay.events(account_id, email, kind) values (v_id, lower(btrim(p_email)), 'created');
  return json_build_object('ok',true,'id',v_id,'code',v_code,'username',v_u,'subject',v_subj,'plan',v_plan,'languages',to_json(v_langs));
exception when unique_violation then return json_build_object('ok',false,'error','email_exists');
end $function$;

-- D) set_plan: plan + languages column + entitlement key, all or nothing
CREATE OR REPLACE FUNCTION pay.admin_set_plan(p_account uuid, p_plan text, p_languages text[] DEFAULT NULL)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pay' AS $function$
declare v_plan text; v_role text; v_res json; v_langs text[]; v_n int;
begin
  if not pay.is_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  v_plan := nullif(btrim(coalesce(p_plan, '')), '');
  select role into v_role from pay.accounts where id = p_account;
  if v_role is null then return json_build_object('ok', false, 'error', 'not_found'); end if;
  if v_role <> 'pupil' then return json_build_object('ok', false, 'error', 'not_pupil'); end if;
  if v_plan is null or v_plan not in ('copper', 'silver', 'gold') then
    return json_build_object('ok', false, 'error', 'bad_plan');
  end if;
  v_res := pay.clean_languages(p_languages, v_plan);
  if not (v_res->>'ok')::boolean then
    return json_build_object('ok', false, 'error', v_res->>'error', 'max', v_res->'max', 'value', v_res->>'value');
  end if;
  if json_typeof(v_res->'languages') <> 'null' then
    v_langs := array(select json_array_elements_text(v_res->'languages'));
  end if;
  v_n := coalesce(array_length(v_langs, 1), 0);
  update pay.accounts set plan = v_plan, languages = v_langs where id = p_account;
  delete from pay.entitlements where account_id = p_account and lesson_id = 'languages';
  if v_n > 0 then
    insert into pay.entitlements (account_id, lesson_id) values (p_account, 'languages') on conflict do nothing;
  end if;
  return json_build_object('ok', true, 'plan', v_plan, 'languages', to_json(v_langs), 'languages_entitlement', v_n > 0);
end $function$;

-- E) list_accounts: return languages next to plan and subject
CREATE OR REPLACE FUNCTION pay.admin_list_accounts()
RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'pay' AS $function$
begin
  if not pay.is_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  return (
    select json_build_object('ok', true, 'accounts', coalesce(json_agg(json_build_object(
      'id', a.id, 'email', a.email, 'username', a.username, 'role', a.role, 'label', a.label,
      'status', a.status, 'created_at', a.created_at, 'subject', a.subject, 'plan', a.plan,
      'languages', a.languages,
      'has_session', exists(select 1 from pay.sessions s where s.account_id = a.id and s.revoked_at is null),
      'lessons', (select coalesce(json_agg(e.lesson_id), '[]'::json) from pay.entitlements e where e.account_id = a.id)
    ) order by a.created_at desc), '[]'::json))
    from pay.accounts a
  );
end $function$;
-- ============================================================================
-- Verified after applying, 2026-12-14 17:46 UTC (calls made as the admin in pay.admins)
--
-- First pass, on eleve.test.copper@9rasmart.com:
--   set_plan(id,'gold',{en,fr}) -> ok, plan=gold, 'languages' key present
--   set_plan(id,'copper',{})    -> ok, plan=copper, key removed
--   set_plan(id,'silver',{en,fr}) -> refused plan_allows_one_language, plan untouched
--   set_plan(id,'silver',{en})  -> ok
--   set_plan(id,'copper',{})    -> ok, back where it started
--
-- Second pass:
--   A) throwaway pupil eleve.tmp.gold@9rasmart.com created with gold + {en,fr}:
--      admin_create_account returned ok with plan=gold and languages=[en,fr];
--      admin_list_accounts returned plan=gold, languages=[en,fr], 'languages' key present;
--      admin_delete_account(p_account) removed it (still_there = false).
--   B) eleve.test.copper@9rasmart.com, before: plan=copper, languages=null, no key.
--      set_plan(id,'silver',{fr}) -> ok, row became plan=silver, languages=[fr], key present.
--      set_plan(id,'gold',{xx})   -> refused bad_language, value xx.
--      set_plan(id,'copper',{en}) -> refused plan_allows_no_language, max 0.
--      set_plan(id,'copper',NULL) -> ok, row back to plan=copper, languages=null, no key.
--   After both passes: admin_create_account has one overload (7 arguments),
--   admin_set_plan one (3 arguments), admin_list_accounts returns languages.

-- ============================================================================
-- 2026-12-14 18:03 UTC - pay.admin_upsert_page: the write path pay.pages never had
--    Before this, nothing in the database could write pay.pages: the only functions
--    touching it were readers (my_pages, admin_list_pages, my_override), RLS is enabled
--    with no policies, and the only grants are postgres and service_role. admin_upsert_lesson
--    writes pay.lessons, which my_pages does not read. So a lesson could be registered and
--    still never reach a pupil. 2,179 page rows existed, all inserted by hand or by script.
--    This function is the missing write path; it runs SECURITY DEFINER under the admin check,
--    so the admin page needs no service key to publish a lesson.
-- pay.admin_upsert_page : the missing write path for pay.pages
CREATE OR REPLACE FUNCTION pay.admin_upsert_page(
  p_name text, p_perm_key text, p_title text, p_storage_path text,
  p_active boolean DEFAULT true, p_subject text DEFAULT NULL,
  p_level text DEFAULT NULL, p_duration_minutes integer DEFAULT NULL)
RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pay' AS $function$
declare v_name text; v_key text;
begin
  if not pay.is_admin() then return json_build_object('ok', false, 'error', 'not_admin'); end if;
  v_name := nullif(btrim(coalesce(p_name, '')), '');
  if v_name is null then return json_build_object('ok', false, 'error', 'bad_name'); end if;
  if nullif(btrim(coalesce(p_storage_path, '')), '') is null then
    return json_build_object('ok', false, 'error', 'bad_storage_path');
  end if;
  v_key := nullif(btrim(coalesce(p_perm_key, '')), '');
  if v_key is null then return json_build_object('ok', false, 'error', 'bad_perm_key'); end if;
  if not exists (select 1 from pay.lessons k where k.id = v_key) then
    return json_build_object('ok', false, 'error', 'bad_perm_key', 'value', v_key);
  end if;
  insert into pay.pages (name, perm_key, title, storage_path, active, subject, level, duration_minutes)
  values (v_name, v_key, coalesce(btrim(p_title), ''), btrim(p_storage_path), coalesce(p_active, true),
          nullif(btrim(coalesce(p_subject, '')), ''), nullif(btrim(coalesce(p_level, '')), ''), p_duration_minutes)
  on conflict (name) do update set
    perm_key = excluded.perm_key, title = excluded.title, storage_path = excluded.storage_path,
    active = excluded.active, subject = excluded.subject, level = excluded.level,
    duration_minutes = excluded.duration_minutes;
  return json_build_object('ok', true, 'page', (select json_build_object(
    'name', p.name, 'perm_key', p.perm_key, 'title', p.title, 'storage_path', p.storage_path,
    'active', p.active, 'subject', p.subject, 'level', p.level, 'duration_minutes', p.duration_minutes)
    from pay.pages p where p.name = v_name));
end $function$;

-- Proof, 2026-12-14 18:03 UTC (throwaway pupil eleve.tmp.page@9rasmart.com, gold, level_2ac):
--   0. pay.pages rows before: 2179
--   1. pupil created through admin_create_account, level_2ac granted through admin_set_entitlements
--   2. pupil's own list through my_pages before: 18 pages, tmp-proof-page absent
--   3. admin_upsert_page('tmp-proof-page','level_2ac','Page de preuve','tmp/proof.html',true,'svt','2ac',50)
--      -> ok, row returned with every field as sent
--   4. pay.pages rows after: 2180 (+1). Pupil's list: 19 pages, tmp-proof-page present.
--   5. admin_upsert_page(same page, p_active => false) -> ok, active=false
--   6. Pupil's list: back to 18 pages, tmp-proof-page absent. Inactive really hides it.
--   7. Cleanup: row deleted, pay.pages back to 2179, throwaway pupil deleted (still_there=false).
--
-- Level filter, measured on live data the same day: 27 pupil accounts, 2 of them with no
-- level entitlement at all (test-pupil-lang@9rasmart.test, test-pupil-prim@9rasmart.test,
-- both active). Those two see every level. pay.pages: 434 rows with level null (visible to
-- any pupil holding the perm_key), 1745 with a level set, 200 of those at level 2ac.

-- ============================================================================
-- 2026-12-14 20:18 UTC - question bank: pay.questions and its functions
--    Table pay.questions holds the QSM questions (level, subject, lesson, prompt,
--    choices jsonb [{k,t}], answer = the k of the right choice, explanation, active,
--    sort). RLS on with no policies: the table is reachable only through the
--    security-definer functions below.
--    Functions: admin_list_questions, admin_create_question, admin_update_question,
--    admin_delete_question (all guarded by the existing pay.is_admin(), which already
--    reads pay.admins.user_id = auth.uid(), so it was left untouched) and
--    my_questions for the pupil side.
--    my_questions takes a session token, not auth.uid(): pupils sign in with a code and
--    a token in pay.sessions, so auth.uid() is null for every real pupil. It resolves the
--    session with pay.session_account(token) exactly as my_pages does, and is granted to
--    anon/authenticated/service_role like my_pages.
--    Errors carry both 'error' (the convention of the other pay.admin_* functions) and
--    'code' (the same value, for callers written against the original draft).
--    Levels are stored lowercased short form ('2ac'), the same shape as pay.pages.level.
--    Proof the same day: created, listed, updated and deleted one question; bad_answer and
--    bad_prompt refused; a non-admin caller got not_admin for list and create with the
--    table left at 0 rows; a pupil session token returned the question with 'answer'
--    stripped; afterwards pay.questions held 0 rows and admin_list_accounts, admin_list_pages
--    and admin_list_lessons still answered ok.

-- QSM questions bank - adapted to the live pay schema (2026-12-14 20:18 UTC)
-- Changes made to the file as received:
--   * pay.is_admin() left alone: the live body is already
--     select exists(select 1 from pay.admins where user_id = auth.uid()), so redefining it
--     (and revoking from public) would only risk breaking the functions that already work.
--   * errors carry both 'error' (the convention of the existing pay.admin_* functions) and
--     'code' (what the received file used), same value in both, so neither caller breaks.
--   * choices/answer check normalises case and spaces on both sides, requires distinct choice
--     keys, and returns bad_prompt instead of failing on the NOT NULL constraint.
--   * my_questions takes a session token like pay.my_pages does: pupils sign in with a code,
--     not with Supabase Auth, so auth.uid() is null for them and the received version could
--     never have answered a pupil.

create table if not exists pay.questions (
  id          uuid primary key default gen_random_uuid(),
  level       text not null,
  subject     text not null default '',
  lesson      text not null default '',
  prompt      text not null,
  choices     jsonb not null default '[]'::jsonb,
  answer      text not null,
  explanation text not null default '',
  active      boolean not null default true,
  sort        integer not null default 0,
  created_by  uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint questions_choices_is_array check (jsonb_typeof(choices) = 'array'),
  constraint questions_answer_not_empty check (length(btrim(answer)) > 0),
  constraint questions_prompt_not_empty check (length(btrim(prompt)) > 0)
);

create index if not exists questions_level_idx  on pay.questions (level, subject, lesson);
create index if not exists questions_active_idx on pay.questions (active, level);

alter table pay.questions enable row level security;

create or replace function pay._q_check(p_choices jsonb, p_answer text)
returns text language plpgsql immutable as $$
declare n int; k int;
begin
  if p_choices is null or jsonb_typeof(p_choices) <> 'array' then return 'bad_choices'; end if;
  n := jsonb_array_length(p_choices);
  if n < 2 or n > 6 then return 'bad_choices'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_choices) c
    where jsonb_typeof(c) <> 'object'
       or btrim(coalesce(c->>'k','')) = ''
       or btrim(coalesce(c->>'t','')) = ''
  ) then return 'bad_choices'; end if;
  select count(distinct lower(btrim(c->>'k'))) into k from jsonb_array_elements(p_choices) c;
  if k <> n then return 'bad_choices'; end if;
  if not exists (
    select 1 from jsonb_array_elements(p_choices) c
    where lower(btrim(c->>'k')) = lower(btrim(coalesce(p_answer,'')))
  ) then return 'bad_answer'; end if;
  return null;
end $$;

create or replace function pay.admin_list_questions(
  p_level text default null, p_subject text default null,
  p_lesson text default null, p_active boolean default null)
returns jsonb language plpgsql security definer set search_path = pay, public as $$
declare rows jsonb;
begin
  if not pay.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_admin', 'code', 'not_admin'); end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.level, q.subject, q.sort, q.created_at), '[]'::jsonb) into rows
  from pay.questions q
  where (p_level is null or q.level = p_level)
    and (p_subject is null or q.subject = p_subject)
    and (p_lesson is null or q.lesson = p_lesson)
    and (p_active is null or q.active = p_active);
  return jsonb_build_object('ok', true, 'questions', rows, 'total', jsonb_array_length(rows));
end $$;

create or replace function pay.admin_create_question(
  p_level text, p_subject text, p_lesson text, p_prompt text,
  p_choices jsonb, p_answer text, p_explanation text default '', p_sort integer default 0)
returns jsonb language plpgsql security definer set search_path = pay, public as $$
declare bad text; q pay.questions;
begin
  if not pay.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_admin', 'code', 'not_admin'); end if;
  if btrim(coalesce(p_prompt,'')) = '' then return jsonb_build_object('ok', false, 'error', 'bad_prompt', 'code', 'bad_prompt'); end if;
  if btrim(coalesce(p_level,'')) = '' then return jsonb_build_object('ok', false, 'error', 'bad_level', 'code', 'bad_level'); end if;
  bad := pay._q_check(p_choices, p_answer);
  if bad is not null then return jsonb_build_object('ok', false, 'error', bad, 'code', bad); end if;
  insert into pay.questions (level, subject, lesson, prompt, choices, answer, explanation, sort, created_by)
  values (lower(btrim(p_level)), coalesce(btrim(p_subject),''), coalesce(btrim(p_lesson),''),
          btrim(p_prompt), p_choices, btrim(p_answer), coalesce(p_explanation,''), coalesce(p_sort,0), auth.uid())
  returning * into q;
  return jsonb_build_object('ok', true, 'question', to_jsonb(q));
end $$;

create or replace function pay.admin_update_question(
  p_id uuid, p_level text default null, p_subject text default null, p_lesson text default null,
  p_prompt text default null, p_choices jsonb default null, p_answer text default null,
  p_explanation text default null, p_active boolean default null, p_sort integer default null)
returns jsonb language plpgsql security definer set search_path = pay, public as $$
declare bad text; q pay.questions; ch jsonb; an text;
begin
  if not pay.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_admin', 'code', 'not_admin'); end if;
  select * into q from pay.questions where id = p_id;
  if q.id is null then return jsonb_build_object('ok', false, 'error', 'not_found', 'code', 'not_found'); end if;
  ch := coalesce(p_choices, q.choices);
  an := coalesce(p_answer, q.answer);
  bad := pay._q_check(ch, an);
  if bad is not null then return jsonb_build_object('ok', false, 'error', bad, 'code', bad); end if;
  update pay.questions set
    level = coalesce(lower(btrim(p_level)), level),
    subject = coalesce(p_subject, subject),
    lesson = coalesce(p_lesson, lesson),
    prompt = coalesce(nullif(btrim(coalesce(p_prompt,'')), ''), prompt),
    choices = ch, answer = btrim(an),
    explanation = coalesce(p_explanation, explanation),
    active = coalesce(p_active, active),
    sort = coalesce(p_sort, sort),
    updated_at = now()
  where id = p_id returning * into q;
  return jsonb_build_object('ok', true, 'question', to_jsonb(q));
end $$;

create or replace function pay.admin_delete_question(p_id uuid)
returns jsonb language plpgsql security definer set search_path = pay, public as $$
begin
  if not pay.is_admin() then return jsonb_build_object('ok', false, 'error', 'not_admin', 'code', 'not_admin'); end if;
  delete from pay.questions where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function pay.my_questions(p_token text, p_level text, p_limit integer default 30)
returns jsonb language plpgsql security definer set search_path = pay, public as $$
declare v_acc uuid; rows jsonb;
begin
  v_acc := pay.session_account(p_token);
  if v_acc is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in', 'code', 'not_signed_in'); end if;
  select coalesce(jsonb_agg(t order by s.sort, s.created_at), '[]'::jsonb) into rows
  from (
    select to_jsonb(q) - 'answer' - 'created_by' as t, q.sort, q.created_at
    from pay.questions q
    where q.active and q.level = lower(btrim(coalesce(p_level,'')))
    order by q.sort, q.created_at
    limit greatest(1, least(coalesce(p_limit,30), 200))
  ) s;
  return jsonb_build_object('ok', true, 'questions', rows);
end $$;

revoke all on function pay.admin_list_questions(text,text,text,boolean) from public;
revoke all on function pay.admin_create_question(text,text,text,text,jsonb,text,text,integer) from public;
revoke all on function pay.admin_update_question(uuid,text,text,text,text,jsonb,text,text,boolean,integer) from public;
revoke all on function pay.admin_delete_question(uuid) from public;
revoke all on function pay.my_questions(text,text,integer) from public;

grant execute on function pay.admin_list_questions(text,text,text,boolean) to authenticated, service_role;
grant execute on function pay.admin_create_question(text,text,text,text,jsonb,text,text,integer) to authenticated, service_role;
grant execute on function pay.admin_update_question(uuid,text,text,text,text,jsonb,text,text,boolean,integer) to authenticated, service_role;
grant execute on function pay.admin_delete_question(uuid) to authenticated, service_role;
grant execute on function pay.my_questions(text,text,integer) to anon, authenticated, service_role;

notify pgrst, 'reload schema';

-- ============================================================================
-- 2026-12-14 20:27 UTC - pay.my_check_answer: a pupil answers one question
--    my_check_answer(p_token text, p_question uuid, p_choice integer) returns boolean.
--    The caller is resolved with pay.session_account(token), never auth.uid(), the same
--    way my_questions does. A bad or expired token raises SQLSTATE 28000 with message
--    'not_signed_in' - the same refusal my_questions reports as {"ok":false,"error":"not_signed_in"}.
--    (A boolean cannot carry my_questions' json error shape, so the refusal is an exception.)
--    p_choice is the 1-based position of the choice in the question's choices array:
--    choice 1 is the first option. Anything outside 1..n returns false.
--    A question that is missing, inactive, or outside the pupil's own level returns an
--    ordinary false, so nothing can be probed: existence and level are not distinguishable.
--    It returns only true/false - never the answer, never the explanation.
--    Proof the same day (throwaway pupil level_2ac, one question at 2ac with answer at
--    position 2, one question at 3ac): choice 2 -> true, choice 1 -> false, the 3ac
--    question -> false, a random uuid -> false, a bad token -> 28000 not_signed_in,
--    choice 0 -> false. Afterwards pay.questions was back to 0 rows and the pupil deleted.

CREATE OR REPLACE FUNCTION pay.my_check_answer(p_token text, p_question uuid, p_choice integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pay' AS $function$
declare
  v_acc uuid;
  v_levels text[];
  v_answer text;
  v_keys text[];
begin
  v_acc := pay.session_account(p_token);
  if v_acc is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;

  select coalesce(array_agg(distinct replace(e.lesson_id, 'level_', '')), '{}')
    into v_levels
  from pay.entitlements e
  where e.account_id = v_acc and e.lesson_id like 'level_%';

  select q.answer,
         array(select t.c->>'k' from jsonb_array_elements(q.choices) with ordinality as t(c, ord) order by t.ord)
    into v_answer, v_keys
  from pay.questions q
  where q.id = p_question
    and q.active
    and (cardinality(v_levels) = 0 or q.level = any(v_levels));

  -- question missing, inactive, or outside the pupil's level: an ordinary false, never a
  -- distinguishable error, so the answer cannot be probed.
  if v_answer is null then
    return false;
  end if;
  if p_choice is null or p_choice < 1 or p_choice > coalesce(array_length(v_keys, 1), 0) then
    return false;
  end if;
  return lower(btrim(v_keys[p_choice])) = lower(btrim(v_answer));
end $function$;

revoke all on function pay.my_check_answer(text, uuid, integer) from public;
grant execute on function pay.my_check_answer(text, uuid, integer) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
