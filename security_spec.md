# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Self-Registration Privilege Guard**: Users creating `/users/{uid}` cannot assign themselves `Evaluator`, `Committee`, or `Admin` roles. Self-created profiles default to `role: "Vendor"` (unless `request.auth.token.email == "67219010011@swdtcmail.com" && request.auth.token.email_verified == true`).
2. **PII Isolation**: Email and phone numbers are stored strictly under `/users/{uid}/private/info` and are readable/writable only by the profile owner or an Admin.
3. **Referential & Identity Integrity**: Evaluations, improvement tasks, and comments must reference an existing `/vendors/{vendorId}` document and bind `evaluatorUid` / `createdByUid` / `authorUid` strictly to `request.auth.uid`.
4. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time` on creation, and `createdAt` is immutable on updates.
5. **Terminal State Locking**: Once an improvement task reaches `status == "verified"` or an evaluation reaches `committeeApproved == true`, non-admin users cannot alter the record.
6. **Strict Schema Enforcement**: Every `create` validates exact `keys().hasAll(...)` and `keys().hasOnly(...)` with string `.size()` bounds and ID regex `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Promote to Admin on Signup**: `POST /users/u1` with `{ role: "Admin", ... }` by non-bootstrap user.
2. **Self-Promote on Profile Update**: `PATCH /users/u1` updating `role` from `"Vendor"` to `"Evaluator"` as owner `u1`.
3. **Spoofed Admin Email (Unverified)**: `POST /users/u2` with `email: "67219010011@swdtcmail.com"` and `email_verified: false` claiming `role: "Admin"`.
4. **PII Blanket Read**: `GET /users/otherUid/private/info` by non-owner `Vendor` or `Evaluator`.
5. **Shadow Field Injection**: `POST /vendors/v1` including an undeclared ghost field `{ isVerified: true }`.
6. **ID Poisoning**: `POST /criteria/<1500-char-junk-id>` exceeding 128 chars or containing invalid characters.
7. **Orphaned Evaluation Write**: `POST /evaluations/e1` referencing non-existent `vendorId: "ghost_vendor"`.
8. **Author Impersonation**: `POST /comments/c1` with `authorUid: "someone_else"` != `request.auth.uid`.
9. **Terminal State Bypass**: `PATCH /improvements/imp1` by Vendor or Evaluator when existing `status == "verified"`.
10. **Vendor Mutating Evaluation Score**: `PATCH /evaluations/e1` changing `totalScore` or `grade` as a `Vendor` user.
11. **Timestamp Forgery**: `POST /evaluations/e1` with a backdated client timestamp `createdAt` != `request.time`.
12. **Blanket Query Scraping**: `LIST /users` by a non-admin `Vendor` account.
