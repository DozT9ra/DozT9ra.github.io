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
