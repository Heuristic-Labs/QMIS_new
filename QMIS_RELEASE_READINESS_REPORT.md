# QMIS ERP - Release Readiness Report (sanitized)

**Date:** 17 December 2026
**Status:** Release prepared, **not released**. Nothing is committed, pushed, deployed or changed on AWS. No production migration has been done or is claimed.
**Scope of this document:** safe to keep in version control. It contains no passwords, hashes, tokens, account identifiers, staff e-mail addresses, host names or other private infrastructure details. The detailed internal reports are kept outside Git.

---

## 1. Changes proposed for release

| Group | Summary |
|---|---|
| SuperAdmin dashboard fix | Optional chaining and defaults on two fee-summary reads; fixes a crash on the dashboard. |
| Biometric authorization | Configuration reads need `hr.read`, writes/imports need `hr.write`; dashboard summary audience is clamped to the caller's role. Device ADMS endpoints and the on-site agent token are unchanged. Teachers, gatekeepers, drivers and coordinators lose read access to device lists and mappings (intended). |
| Database identity safety | Opt-in startup guard (`QMIS_REQUIRE_TEST_DB=1`) and test/Playwright guards that refuse the staging database, the production candidates and any AWS host. No effect on production runtime. |
| Temporary credential security (new) | Per-person random temporary passwords (16 characters, about 92 bits, no shared prefix), a configurable expiry (default 72 h), enforced at login and on existing sessions, consumed by the first password change, admin/HR reissue that invalidates the previous credential and restarts expiry, audit rows that never contain the secret. Alembic `0033_temp_credential_expiry` adds one nullable column. |
| Batch reissue tooling (new) | `reissue_staff_credentials.py`: dry-run by default, local database only, requires an approval reference to apply. Skips accounts that already changed their password, inactive accounts and central administrators. Delivery file is written to the git-ignored `local/` folder. Not run on any real data. |
| Environment configuration | `QMIS_ENV_FILE` selects an alternate git-ignored env file; `.env.example` and `production.env.template` contain placeholders only. |
| Test fixes | Playwright `browserLogin` waits for the page load (fixes a navigation race); a latent bug in an opt-in PostgreSQL migration test was fixed without weakening any assertion. |
| Insecure tooling removed | `ensure_parent_test_user.py` (hard-coded known password, no dependents) deleted. A tracked file of demo credentials was untracked (it remains in history, see section 5). |
| `.gitignore` | Ignores `/local/`, test output folders, scratch scripts, `__pycache__/`, one-off credential scripts and fix-up SQL; allows only this sanitized report through the `*.md` rule. |

Excluded from the release: `local/`, plaintext credential exports, staff Excel files, database dumps, SQL containing password hashes, local env files, the one-off spreadsheet spot-check script, `tmp_jiti_*` scratch files, Playwright output folders, and the sensitive migration/sanitization reports.

---

## 2. Test results (all on disposable databases)

| Suite | Result |
|---|---|
| Backend pytest (in-memory SQLite) | **1194 passed, 0 failed, 6 skipped** (baseline 1183 / 0 / 5; 11 new tests) |
| Temporary-credential tests | 10 passed (expiry, session kill, reissue invalidation, single use, legacy rows, lockout, batch eligibility) |
| Migration test (SQLite) and PostgreSQL 18 variant | passed; additive, idempotent, reversible, existing rows keep NULL (PostgreSQL run: 42 passed) |
| Candidate V2 security validation (clone) | 86/86 |
| Candidate V1 security validation (clone) | 65/65 |
| Playwright on a disposable clone of V2 | **55 passed** |
| Frontend production build | passed |
| ESLint | pre-existing backlog (about 550 errors, mostly unused variables and globals); reviewed: none are runtime or security issues; none introduced by the release files |

Skipped tests (all environment-related): opt-in PostgreSQL migration tests (need `TEST_PG_URL`; run separately above), tests needing a file-based SQLite engine, and a reconciliation test needing a roster workbook that is deliberately not in Git.

---

## 3. Secure Candidate V2 (local only)

- V1 candidate and its dump/checksum are untouched.
- V2 is a separate database cloned from V1 and migrated to `0033`; row counts equal V1; no expiry is stamped yet and no credential has been changed.
- Verified on disposable clones: 120 staff intact with correct HR mappings; two central administrators preserved; no demo accounts; no known default passwords; expired credentials cannot authenticate; forced change works; lockout works; reissue invalidates previous credentials; changed-password and disabled accounts are untouched by a reissue; no synthetic test data; integrity and migrations verified.
- Credential state (read-only check): all accounts still carry their original temporary credentials (no password hash differs from V1), every account still requires a password change, none is deactivated, no reissue or password-change audit rows exist, and **no expiry value is populated yet** (existing accounts have no expiry until a reissue stamps one).
- A custom-format backup of V2 in its current state (no credential reissue) was taken on 17 Dec 2026 and verified with `pg_restore --list` (408 entries). SHA-256 `6be116489d9f2482c71f24ac0172dc77bcee0d823e30ab4efa834db427ba714c`. The dump itself is kept outside Git. If credentials are later reissued, a new timestamped dump and checksum will be made; this one is never overwritten.

---

## 4. Credential rollout plan (needs approval; nothing executed)

1. Confirm whether the existing temporary credentials were already distributed to staff (and to whom). If yes, treat those credentials as exposed; if some staff already changed their password, those accounts are left alone.
2. Approve the cutover: which accounts are reissued (default: only accounts that have not yet changed their password), expiry window and the maintenance slot.
3. Run the reissue as a dry run, review counts, then apply with a recorded approval reference. Delivery files are produced locally and must be handed to one named custodian.
4. Deliver individually (official e-mail, WhatsApp or in person by HR); never a shared sheet or group chat; delete delivery files after distribution.
5. After the expiry date, HR reissues for anyone who has not signed in.
6. Central administrators: credentials are verified by the owner securely; no reset without approval; each administrator sets a personal password at first login; consider MFA or IP restriction after go-live.
7. Roll out by role in batches (administrators, HR, leadership, teachers).

The live accounts that cannot sign in today are a subset of the 120 staff. Their previously prepared SQL is **not to be executed**: it overwrites passwords that may have changed since, re-activates accounts that may have been disabled on purpose, writes no audit row, and has no rollback hook. The replacement is the guarded reissue above, applied only after a read-only comparison shows which of those accounts are still on their temporary password and still active.

---

## 5. Repository security review

- No real staff passwords, cloud keys, payment keys or SMTP secrets were found in the tracked files or in history.
- A demo-credentials text file (`cred.txt`) was tracked in earlier commits. This release commit deletes it, so it is no longer tracked going forward. **Earlier commits, and any clone or fork made before this commit, may still contain it.** It holds demo-role passwords only, but treat them as burned and never reuse them anywhere real. Git history is **not** rewritten; doing so would need explicit approval and a coordinated force-push.
- `backend/.env.example` now holds placeholders only (no default passwords or secrets); demo accounts exist only when `ENVIRONMENT=development`, and production start-up refuses default JWT secret, default database password, `OTP_DEBUG`, `INTEGRATIONS_MODE=demo` and wildcard CORS. Central administrator identifiers for the validation script come from runtime configuration, not from the repository.
- Some tracked fixtures contain staff e-mail addresses (personal data only, no secrets).
- Hash material printed in one terminal session was treated as sensitive; the hashes correspond to temporary credentials that follow the same rotation as section 4.

---

## 6. AWS migration (blocked)

Authentication is still blocked: only an expired session exists and no IAM/SSO user is available. Nothing was run against AWS. Once access is provided:

1. Verify the account and region; do not use the root account.
2. Open a port-forward session to the private database (it stays private; no security group changes).
3. Test authentication locally; run `aws_compare_readonly.py` (rehearsed locally: refuses any target other than the local tunnel, read-only sessions, prints counts and masked values only).
4. Compare schema, users, roles, permissions and row counts against V2; choose a **selective, additive** migration (upsert staff and HR rows, add roles/permissions, apply migrations) unless the comparison proves a full replacement loses nothing.
5. Backup the database, take a snapshot, run a validation restore, rehearse the migration, then migrate in an agreed window with a tested rollback.

**Deployment order:** apply migration `0033` before the new application version starts. The new code reads the new column.

Not allowed without approval: replacing the AWS database, running the old fix-up SQL, changing security groups, making the database public.

---

## 7. Other readiness items

- **HTTPS:** the load balancer is HTTP only. A certificate needs a domain name (decision pending). Then: certificate, HTTPS listener, HTTP-to-HTTPS redirect, CORS origin update, forwarded-header trust.
- **Payments:** Razorpay stays in test mode; webhook signature, single-credit and replay protections are tested locally.
- **Integrations:** biometric ADMS is disabled (`ESSL_ADMS_ENABLED=false`) and asserted by tests; ProTrack is a bus-tracking dependency only (503 when unset); WhatsApp, SMTP and Razorpay values are placeholders in the template.
- **In-process rate limiter:** login rate limiting is per process, not shared across ECS tasks; account lockout is database-backed and works across tasks. A WAF or ALB rate rule is recommended.

---

## 8. Open decisions and risks

Decisions pending: confirm distribution status of existing credentials; approve cutover and delivery process; central administrator credential verification (owner); domain name; transport records, teacher allocations, original audit logs, one mistyped staff e-mail; real student/parent import.

Risks: HTTP-only transport until HTTPS; the previously shared database password should be rotated before and after migration; broad `ops.read`/`ops.write` permissions (recommend a post go-live review); the HR reset path re-activates accounts (pre-existing; flagged, not changed).

**Verdict:** code and Candidate V2 are ready for review. Production migration and deployment are blocked on AWS authentication and the approvals listed above.
