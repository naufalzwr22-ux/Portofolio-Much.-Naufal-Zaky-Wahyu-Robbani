# Security Specification & Threat Model

## 1. Data & Access Invariants

1. **Owner-Only Write Boundary**: Only a verified Google-authenticated user (`request.auth.token.email_verified == true`) whose `request.auth.uid` exists in `/admins/$(request.auth.uid)` with `role == "owner"` can create, update, or delete any portfolio document (`portfolio_profile`, `portfolio_projects`, `portfolio_skills`, `portfolio_contact`, `portfolio_settings`, `portfolio_media`).
2. **Non-Mutable Admin Allowlist**: `/admins/{adminUid}` cannot be listed, created, updated, or deleted from any client SDK (`allow list, create, update, delete: if false;`). Only an authenticated verified user reading their own UID document (`request.auth.uid == adminUid`) may check whether their own owner document exists.
3. **Public Read-Only Portfolio**: Unauthenticated visitors and unauthorized signed-in accounts may read published portfolio data (`portfolio_profile/main`, `portfolio_projects/*`, `portfolio_skills/main`, `portfolio_contact/main`, `portfolio_settings/main`, and direct `get` on `portfolio_media/{mediaId}`), and receive `PERMISSION_DENIED` on every write or admin probe.
4. **Strict Field Allowlists & Payload Bounds**: Every create validates exact required and allowed keys (`keys().hasAll(...) && keys().hasOnly(...)`) plus strict string lengths, array size caps, enum values, `ownerUid == request.auth.uid`, and server-enforced `updatedAt == request.time`. Every update restricts `affectedKeys().hasOnly(...)`.
5. **Default-Deny Catch-All**: Any collection or document path not explicitly matched is denied (`allow read, write: if false;`).

## 2. Adversarial "Dirty Dozen" Payloads

1. **Unauthenticated Create Project**: `request.auth == null` writing to `/portfolio_projects/hack1` -> `PERMISSION_DENIED`.
2. **Unauthenticated Update Profile**: `request.auth == null` patching `/portfolio_profile/main` -> `PERMISSION_DENIED`.
3. **Unauthorized Signed-In User Write**: Non-owner Google user (`uid: "attacker-1"`) creating `/portfolio_projects/hack2` -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation**: Authenticated user creating `/admins/attacker-1` with `{ role: "owner" }` -> `PERMISSION_DENIED`.
5. **Admin List Enumeration**: Authenticated non-owner querying `list /admins` -> `PERMISSION_DENIED`.
6. **Cross-User Admin Read**: Authenticated user reading `/admins/real-owner-uid` -> `PERMISSION_DENIED`.
7. **Unverified Email Token Spoof**: User with `email_verified: false` matching owner UID attempting write -> `PERMISSION_DENIED`.
8. **Shadow / Ghost Field Injection**: Owner writing `{ ...validProject, isAdminOverride: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects extra keys).
9. **Identity Spoofing on Payload**: Owner writing `ownerUid: "someone-else"` -> `PERMISSION_DENIED`.
10. **Client-Forged Timestamp**: Owner writing `updatedAt: new Date(0)` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Path Variable ID Poisoning**: Attempting to write `/portfolio_projects/bad$id/../../../etc` or >128-char ID -> `PERMISSION_DENIED`.
12. **Resource Exhaustion / Oversized Payload**: Writing 2MB string into `title`, 100 items into `additionalMediaRefs`, or >900KB `dataUrl` into `portfolio_media` -> `PERMISSION_DENIED`.
