# 9raSmart — pending work handoff (2026-12-08, Instinct task agent)

Everything here is UNPUBLISHED work waiting on Ayoub's decisions. This directory lives on
`main` but starts with `_`, so Jekyll excludes it from the built site: it is visible in the
public repo on GitHub but NOT served on 9rasmart.com (verified 404 at save time).

## Files

| File | What it is | Destination when approved |
|---|---|---|
| `_pending/doroos.responsive.candidate.html` | Pupil home = current live doroos.html + responsive desktop layout (@media min-width:900px: wrap 1100px, subject grid 5-col, video/book rows 2-col, loginCard 520px centered) + applyLang re-labels dynamic `.wp` watch buttons (مشاهدة fix) + book titles `dir='auto'` (bidi fix). 0 demo refs. | Replace `doroos.html` on main |
| `_pending/jod-index.one-subject.candidate.html` | Teacher space, ONE subject + level bar (Ayoub's 12:45 feedback), responsive, book row renamed "كتاب 9raSmart · اللغة العربية · الأولى إعدادي · نسخة الأستاذ · الموسم الدراسي 2026-2027". Logo restored to ./3-owl192.png. GATED on key-convention answer, see below. | Teacher space entry page (served via page.html?p=jod-index.html — content lives in the private `content` bucket, perm key 'jodadat') |
| `_pending/book-titles.sql` | 9 UPDATEs on pay.pages renaming pupil books to "كتاب 9raSmart · <subject> · الأولى إعدادي · نسخة التلميذ · الموسم الدراسي 2026-2027". Run ONLY on publish word; verify titles after. | Supabase SQL editor (tab pattern: /tmp/sq.sh, "Run without RLS" dialog on pay tables) |
| `_pending/rollback/doroos.pre-redesign.html` | Pupil home as it was before the 12:21 redesign publish (= git sha f13684f:doroos.html, also recoverable from history). | Restore to doroos.html only if Ayoub asks to revert |

## Gate states (as of 19:15 UTC 2026-12-08)

1. PUBLISH WORD (pupil responsive + book titles): Ayoub approved design ("جميل") and asked for the
   book rename; main holds the publish word. Pupil candidate + SQL can ship INDEPENDENTLY of the
   teacher space. Steps: commit candidate as doroos.html, run book-titles.sql, verify live with
   ?v=N cache-buster (site caches hard; check documentElement.outerHTML markers), screenshots.
2. TEACHER SPACE — KEY CONVENTION (question with Ayoub): per subject+level keys
   ('jodadat:ar:1ap') vs one global 'jodadat' key. pay.entitlements(account_id uuid, lesson_id text)
   can hold either WITHOUT schema change. Per-subject keys need convention adoption in the grant
   path (admin_create_account / redeem), the my_pages check, and the jod-index filter, plus
   migrating existing accounts off the broad key. DO NOT publish the teacher space as
   "one subject enforced" while the server grants one broad key — current layout is display-only.
3. 1AC TEACHER MANUAL (question with Ayoub): the Arabic teacher book is livre-ar-1ac-ens.pdf
   (collège 1AC) while the jodadat are primary year 1. Kept from his v7 source. Hide from
   primary-level selection unless he confirms intended.
4. PDF COVERS (offered, no answer yet): prepend branded cover page
   (كتاب 9raSmart · الموسم الدراسي 2026-2027 + owl + subject) to each livre PDF, re-upload under
   same filenames (links keep working). Modifies stored content — needs his go-ahead.

## After the teacher key convention is decided — required live tests

1. Teacher session with subject A + level 1 → sees only subject A level 1.
2. Direct link to subject-B / level-2 jodadat page with the same session → denied.
3. Pupil session → teacher resources (jod pages, dlPdf manuels) → denied.
Test accounts exist: test.pupil@example.com (entitlement 'level_1ac'), test.teacher@example.com.
Test codes used: 9RA-TEST-2026, 9RA-TEST2, 9RA-TEST3 (all consumed; TEST3 had an active session).

## Cleanup owed

- DELETE `preview-t4k9x2-ens.html` from main (temporary unlisted teacher preview Ayoub has open)
  once he gives his verdict on the teacher space, or on main's word. One delete-commit.
- Test rows: test.pupil / test.teacher accounts and the 9RA-TEST* codes resist SQL DELETE
  (silently no-op) — remove via Supabase dashboard UI (Table editor / Storage UI Delete action).
- Delete `_pending/` itself once its contents are shipped or rejected.

## Known issues (reported, unfixed)

- is13/is15 lesson videos: missing assets in bucket (main aware, no reply).
- ?r=teacher landing tab title reads "Mes cours | 9raSmart" instead of "Espace enseignants"
  (cosmetic, in the pre-landing script of doroos.html).
- Supabase storage serves .html as text/plain + sandbox CSP — never host previews there.

## Mechanics (proven this session)

- GitHub web commit: open /edit/main/<file> or /new/main?filename=<name>, inject content as
  base64 chunks into window.__b64 via execute-js --script-file, then
  atob→TextDecoder→focus .cm-content→execCommand('selectAll')+('insertText',false,text),
  Commit changes dialog → Commit. CodeMirror virtualizes DOM (textContent is partial — normal).
  Verify with raw.githubusercontent.com byte-compare (raw caches ~2min on main; pin by sha).
  Pages deploy takes 1.5-3 min after commit; 404 until then.
- Cloud browser viewport: set-viewport applies after focus-tab; verify window.innerWidth.
- Live preview rendering on neutral host: document.write injected file on https://example.com/?demo=N.
- redeem_code: code_hash = encode(digest(upper(code),'sha256'),'hex'); blocks on used_at, expiry,
  any non-revoked session (device_locked). pay.entitlements columns: account_id, lesson_id only.

## Contact / accounts

- Supabase project gcsopaaztaksghkaoqvm; buckets content/videos private; edge function play.
- Vault logins: "GitHub DozT9ra" (github.com), "Supabase 9raSmart admin" (supabase.com).
- Admin panel password was changed by Ayoub himself — DO NOT reset it; no admin session exists,
  only DB-token play-function tests.
