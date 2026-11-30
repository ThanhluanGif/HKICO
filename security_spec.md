# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Single Exclusive Superadmin Authority**: ONLY the single verified Google account `nluan5517@gmail.com` (`email_verified == true`) is Superadmin. No delegated `/admins/{uid}` elevation is permitted.
2. **Invite-Gated Teacher Authority**: Active Teachers sign in via verified Google Sign-In (`email_verified == true`) and MUST match an active `/teacher_invites/{sha256(email.lower())}` AND an active `/teacher_accounts/{teacherId}` provisioned exclusively by Superadmin. Uninvited Google accounts are denied at both client auth resolution and Firestore Rules.
3. **Class Approval Workflow**: Teachers may create classes only when `canCreateClasses == true`, only within their granted `allowedSubjects`, and strictly with `status == 'pending_approval'`. Only Superadmin may transition a class to `'active'` or `'rejected'`.
4. **Teacher-Scoped Student Isolation**: Teachers may create, edit, reset passwords for, and inspect attempts of students ONLY within classes they own/teach (`teacherId == currentTeacherId()` or active class teacher) when `canManageStudents == true`. Teachers cannot read or modify other teachers' classes or students, and cannot mutate student exam attempts.
5. **Credential Isolation & Rule-Verified Student Sessions**: Password verifier hashes in `/student_credentials/{code}` are readable/writable only by Superadmin or the owning Teacher of that student. Students sign in via Anonymous Auth + `/student_sessions/{authUid}` verified against `verifierHash` and `credentialVersion`.
6. **Account Ownership & Anti-Escalation**: Students cannot escalate `role` to `'superadmin'` or `'teacher'`, cannot bypass `'suspended'` status, and cannot modify `classId`, `classCode`, `teacherId`, or `grade`. Teachers cannot escalate `role` to `'superadmin'` or self-grant additional `allowedSubjects`.
7. **Scoped Messaging Hub Isolation**: `/conversations/{conversationId}` and `/conversations/{conversationId}/messages/{messageId}` enforce participant/class/teacher membership:
   - `student_teacher`, `teacher_superadmin`, `teacher_teacher`: accessible only to `currentActorId() in participantIds` (plus Superadmin oversight).
   - `class_group`: accessible only to the class teacher, active members of that `classId`, and Superadmin; student posting is blocked by Firestore Rules whenever `classes/{classId}.chatEnabled == false`.
   - `teacher_lounge`: accessible only to active Teachers and Superadmin.
8. **Strict Schema & Size Guards**: Every document enforces `hasAll` + `hasOnly`, string `.size()` limits, valid ID regex (`^[a-zA-Z0-9_\-]+$`), array bounds, and `request.time` server timestamps.
