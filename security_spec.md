# Security Specification — Signature S Career OS

## 1. Data Invariants
1. All documents live strictly under `/users/{userId}/...` and are readable/writable only when `request.auth != null && request.auth.uid == userId`.
2. Write operations require `request.auth.token.email_verified == true`.
3. Every document stores an immutable `ownerId` matching `request.auth.uid` and the path `{userId}`.
4. Document IDs are validated with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-doc operations.
5. `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must equal `request.time` on create and update.
6. Every string has an explicit `.size()` bound. Every list has an explicit `.size()` bound and first-element type check when non-empty.
7. Every update explicitly allowlists mutable fields with `affectedKeys().hasOnly(...)` and runs the full `isValid[Entity](incoming())` helper.
8. Every `allow list` explicitly checks `resource.data.ownerId == request.auth.uid` in addition to path ownership.
9. Default deny catch-all sits at the root of `match /databases/{database}/documents`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice/meta/profile`.
2. Authenticated user `bob` reading `/users/alice/worksheets/ws1`.
3. Authenticated user `bob` creating `/users/alice/tasks/t1` with `ownerId: 'alice'`.
4. User `alice` creating `/users/alice/tasks/t1` with spoofed `ownerId: 'bob'`.
5. User `alice` creating `/users/alice/tasks/t1` with an extra shadow field `isAdmin: true`.
6. User `alice` creating `/users/alice/tasks/t1` with unverified email (`email_verified: false`).
7. User `alice` creating `/users/alice/tasks/` with an oversized 200-char document ID or invalid chars (`../bad`).
8. User `alice` updating `/users/alice/tasks/t1` to change `ownerId` or `createdAt`.
9. User `alice` updating `/users/alice/tasks/t1` with `title` exceeding 200 characters (Value Poisoning).
10. User `alice` creating `/users/alice/projects/p1` with `milestones` array length > 50 or invalid `status: 'FakeStatus'`.
11. User `alice` creating `/users/alice/sessions/s1` with `durationMinutes: 99999` or client-forged `createdAt`.
12. User `alice` updating `/users/alice/meta/profile` with `restDays` containing a non-string element or > 100 entries.
