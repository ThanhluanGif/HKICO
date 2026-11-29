# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped verified admin (`nluan5517@gmail.com`) or users listed in `/admins/{uid}` may create, edit, suspend, reset passwords for, or delete `/student_accounts/{accountId}`, `/account_codes/{code}`, and `/student_credentials/{code}`, or list all `/users/{profileId}` profiles.
2. **Credential Isolation**: Password verifier hashes in `/student_credentials/{code}` are strictly readable and writable ONLY by Admins. No student or unauthenticated user can read password hashes.
3. **Rule-Verified Code + Password Sessions**: Creating or updating `/student_sessions/{authUid}` requires matching `request.auth.uid`, an active `/student_accounts/{accountId}`, matching `credentialVersion`, and `hashing.sha256(proofKey.toUtf8()).toBase64() == verifierHash`. Changing or resetting a student's password increments `credentialVersion`, immediately invalidating older sessions.
4. **Account Ownership & Anti-Escalation**: A signed-in student (via verified Google email or active `/student_sessions/{authUid}`) can read/create/update only their own `/users/{profileId}` document, cannot set `role` to `'admin'`, cannot override `status` to `'active'` if suspended, and cannot modify `accountId` or `studentCode`.
5. **PII Isolation & Master Gate**: Student email addresses and notes in `/student_accounts` and `/users` are readable only by the account owner or an Admin. `/users/{profileId}/attempts` and `/users/{profileId}/active_session` verify active parent status and ownership on every operation.
6. **Strict Schema & Size Guards**: Every document enforces `hasAll` + `hasOnly`, string `.size()` limits, valid ID regex (`^[a-zA-Z0-9_\-]+$`), array size bounds, and `request.time` server timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Role Escalation**: Student writes `/users/{profileId}` with `{ role: 'admin', ... }`. -> `PERMISSION_DENIED`.
2. **Ghost Field Injection (Shadow Write)**: User creates `/users/{profileId}` or `/student_sessions/{uid}` with extra fields. -> `PERMISSION_DENIED` (`hasOnly` rejects).
3. **Unverified Email Spoofing**: Token has `email: 'nluan5517@gmail.com'`, `email_verified: false`. -> `PERMISSION_DENIED`.
4. **Credential Hash Scraping**: Non-admin reads `/student_credentials/{code}`. -> `PERMISSION_DENIED`.
5. **Wrong Password Session Forgery**: Student writes `/student_sessions/{uid}` with wrong `proofKey`. -> `PERMISSION_DENIED` (`hashing.sha256` mismatch).
6. **Stale Session After Password Reset**: Student uses old `student_sessions` after Admin increments `credentialVersion`. -> `PERMISSION_DENIED`.
7. **Suspended Student Bypass**: Student with `status: 'suspended'` creates a new session, attempt, or leaderboard entry. -> `PERMISSION_DENIED`.
8. **Code Enumeration**: Student runs `list` on `/account_codes` or `/student_sessions`. -> `PERMISSION_DENIED`.
9. **Cross-User Attempt Read**: Student A reads `/users/{studentB}/attempts/att_1`. -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Client writes document with ID containing 150+ chars or `@`/`.` characters. -> `PERMISSION_DENIED` (`isValidId`).
11. **Leaderboard Spoofing**: Student A creates `/leaderboard/{id}` with `userId: studentB`. -> `PERMISSION_DENIED`.
12. **Client Timestamp Spoofing**: Client submits `createdAt` different from `request.time`. -> `PERMISSION_DENIED`.
