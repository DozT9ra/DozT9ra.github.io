-- 9raSmart - pay schema notes (accounts and plans)
-- Project: gcsopaaztaksghkaoqvm, Supabase, schema pay.
-- These changes were applied by hand in the Supabase SQL editor (dashboard), not by a
-- migration runner. This file is the record: what was applied, when, and the exact SQL,
-- so nobody has to open the SQL editor to find out what the schema is.

-- ============================================================================
-- 1) 2026-12-14 ~10:20 UTC - pay.accounts.plan
--    The plan of a pupil account. No default: every account created before this
--    column, and every account created through the old 5-argument
--    admin_create_account, has plan = NULL.
ALTER TABLE pay.accounts ADD COLUMN IF NOT EXISTS plan text;

-- ============================================================================
-- 2) 2026-12-14 17:37 UTC - admin_list_accounts() now returns plan
-- 3) 2026-12-14 17:37 UTC - dropped the 5-argument admin_create_account overload
--    admin_create_account(p_email, p_role, p_label, p_username, p_subject, p_plan)
--    is now the only create path. Its body was not changed by this edit.
-- 4) 2026-12-14 17:37 UTC - admin_set_plan(p_account, p_plan, p_languages)
--    Replaces admin_set_plan(p_account uuid, p_plan text). Writes the plan and the
--    'languages' entitlement in one transaction; refuses a plan/language pair the
--    plan does not allow, before writing anything.
--
-- Languages are not a column: they are the entitlement key 'languages' in
-- pay.entitlements, written by the same path admin_set_entitlements uses.
-- Limits: copper = no language, silver = at most 1, gold = at most 2.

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
-- Verified after applying, 2026-12-14 17:39 UTC, on eleve.test.copper@9rasmart.com
-- (the calls ran as the admin whose user_id is in pay.admins):
--   1. admin_set_plan(id, 'gold', ARRAY['en','fr'])   -> ok, plan=gold, 'languages' entitlement present
--   2. admin_set_plan(id, 'copper', '{}')             -> ok, plan=copper, 'languages' entitlement removed
--   3. admin_set_plan(id, 'silver', ARRAY['en','fr']) -> refused: plan_allows_one_language (max 1),
--                                                        plan left untouched at copper
--   4. admin_set_plan(id, 'silver', ARRAY['en'])      -> ok, plan=silver, 'languages' present
--   5. admin_set_plan(id, 'copper', '{}')             -> ok, back to plan=copper, no 'languages' key
-- admin_list_accounts() afterwards returned plan=copper for that account, plan=silver for
-- eleve.test.silver@9rasmart.com, and null for the older accounts that never had a plan.
-- admin_create_account has one overload left, 6 arguments, ending in p_plan.
