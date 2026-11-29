# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Single Exclusive Admin Authority**: ONLY the single verified Google account `nluan5517@gmail.com` (`email_verified == true`) is Admin. No delegated `/admins/{uid}` elevation is permitted, and all other Google emails are blocked at both client sign-in and Firestore rules.
2. **Credential Isolation**: Password verifier hashes in `/student_credentials/{code}` are strictly readable and writable ONLY by `nluan5517@gmail.com`. No student or unauthenticated user can read password hashes.
3. **Rule-Verified Code + Password Sessions**: Students sign in strictly with Admin-issued Student Code (`TE-XXXXXX` format) + Password via Anonymous Auth and rule-verified `/student_sessions/{authUid}`, requiring matching `request.auth.uid`, an active `/student_accounts/{accountId}`, matching `credentialVersion`, and `hashing.sha256(proofKey.toUtf8()).toBase64() == verifierHash`. Changing or resetting a student's password increments `credentialVersion`, immediately invalidating older sessions.
4. **Account Ownership & Anti-Escalation**: A signed-in student (active `/student_sessions/{authUid}`) can read/create/update only their own `/users/{profileId}` document, cannot set `role` to `'admin'`, cannot override `status` to `'active'` if suspended, and cannot modify `accountId` or `studentCode`.
5. **PII Isolation & Master Gate**: Student contact emails and notes in `/student_accounts` and `/users` are readable only by the account owner or `nluan5517@gmail.com`. `/users/{profileId}/attempts` and `/users/{profileId}/active_session` verify active parent status and ownership on every operation.
6. **Strict Schema & Size Guards**: Every document enforces `hasAll` + `hasOnly`, string `.size()` limits, valid ID regex (`^[a-zA-Z0-9_\-]+$`), array size bounds, and `request.time` server timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthorized Google Login**: Verified Google user `other@gmail.com` attempts to read/write `/users`, `/student_accounts`, `/leaderboard`, or `/admins`. -> `PERMISSION_DENIED` (only `nluan5517@gmail.com` is permitted via Google Auth).
2. **Self-Role Escalation**: Student writes `/users/{profileId}` with `{ role: 'admin', ... }` or writes `/admins/{uid}`. -> `PERMISSION_DENIED`.
3. **Ghost Field Injection (Shadow Write)**: User creates `/users/{profileId}` or `/student_sessions/{uid}` with extra fields. -> `PERMISSION_DENIED` (`hasOnly` rejects).
4. **Unverified Email Spoofing**: Token has `email: 'nluan5517@gmail.com'`, `email_verified: false`. -> `PERMISSION_DENIED`.
5. **Credential Hash Scraping**: Non-admin reads `/student_credentials/{code}`. -> `PERMISSION_DENIED`.
6. **Wrong Password Session Forgery**: Student writes `/student_sessions/{uid}` with wrong `proofKey`. -> `PERMISSION_DENIED` (`hashing.sha256` mismatch).
7. **Stale Session After Password Reset**: Student uses old `student_sessions` after Admin increments `credentialVersion`. -> `PERMISSION_DENIED`.
8. **Suspended Student Bypass**: Student with `status: 'suspended'` creates a new session, attempt, or leaderboard entry. -> `PERMISSION_DENIED`.
9. **Code Enumeration**: Student runs `list` on `/account_codes` or `/student_sessions`. -> `PERMISSION_DENIED`.
10. **Cross-User Attempt Read**: Student A reads `/users/{studentB}/attempts/att_1`. -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Client writes document with ID containing 150+ chars or `@`/`.` characters. -> `PERMISSION_DENIED` (`isValidId`).
12. **Client Timestamp Spoofing**: Client submits `createdAt` different from `request.time`. -> `PERMISSION_DENIED`.
