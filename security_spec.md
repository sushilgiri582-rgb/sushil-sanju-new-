# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants

1. **Owner-Only Mutations**: Only the authenticated, email-verified owner (`sushilgiri582@gmail.com` / authorized `/admins/{uid}` document) may create, edit, publish, unpublish, or delete `memories`, `categories`, or `admins` documents.
2. **Draft Privacy Invariant**: Any `memories` document with `status == 'draft'` MUST be unreadable (`get` and `list` denied) to unauthenticated visitors and non-owner users.
3. **Public Read Scope**: Public visitors may only read `memories` where `resource.data.status == 'published'`, `categories`, and `hopes`. They can never read `/admins/{adminId}` or `draft` memories.
4. **No Public Admin Registration**: Non-owner users cannot create or escalate `/admins/{uid}` documents; only the bootstrapped owner email with `email_verified == true` can establish their own owner record.
5. **Strict Schema & Volumetric Bounds**: All strings enforce `.size()` bounds, arrays are strictly capped (`photos.size() <= 25`, `videos.size() <= 10`, `tags.size() <= 15`), `createdAt` and `ownerId` are immutable, and server timestamps (`request.time`) are enforced.
6. **Storage Path Isolation**: Draft media under `/memories/drafts/{ownerUid}/{memoryId}/{fileName}` is strictly readable and writable by the verified owner only. Published media under `/memories/published/{memoryId}/{fileName}` is readable publicly and writable/deletable by the verified owner only, with MIME type and file size limits enforced.

## 2. The "Dirty Dozen" Adversarial Payloads

1. Unauthenticated visitor attempts `get` on a `draft` memory -> `PERMISSION_DENIED`.
2. Unauthenticated visitor attempts `list` on `/memories` without filtering `status == 'published'` -> `PERMISSION_DENIED`.
3. Non-owner authenticated user attempts `create` on `/memories/{id}` -> `PERMISSION_DENIED`.
4. Non-owner authenticated user attempts `create` on `/admins/{uid}` to register as admin -> `PERMISSION_DENIED`.
5. Spoofed user with `email == 'sushilgiri582@gmail.com'` and `email_verified == false` attempts admin write -> `PERMISSION_DENIED`.
6. Owner attempts shadow update adding unexpected field `isBypassed: true` -> `PERMISSION_DENIED`.
7. Attacker attempts ID poisoning with 1.5KB junk document ID -> `PERMISSION_DENIED`.
8. Attacker attempts to mutate immutable `ownerId` or `createdAt` on `/memories/{id}` -> `PERMISSION_DENIED`.
9. Attacker attempts to forge client timestamp `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. Attacker attempts to submit unbounded `tags` array (> 15 items) or oversized `title` (> 160 chars) -> `PERMISSION_DENIED`.
11. Unauthenticated visitor attempts to read `/admins/{adminId}` (PII email exposure) -> `PERMISSION_DENIED`.
12. Unauthenticated visitor attempts to `delete` or `update` a `/hopes/{hopeId}` note -> `PERMISSION_DENIED`.
