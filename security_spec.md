# QLove Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Ownership:** Every document under `/users/{userId}` and its subcollections (`/matches/{matchId}`, `/friends/{friendId}`) is strictly owned by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **Master Gate:** Subcollection operations (`get`, `create`, `update`, `delete`) on `/users/{userId}/matches/{matchId}` and `/users/{userId}/friends/{friendId}` require the parent `/users/{userId}` document to exist.
3. **Immutable Identity & Timestamps:** `uid`, `ownerId`, `createdAt`, `playedAt`, and `connectedAt` cannot be spoofed, set to another user's UID, mutated after creation, or forged with client clocks (`== request.time`).
4. **Strict Keys & Volumetric Bounds:** Every entity validates required keys (`hasAll`), forbids extra shadow/ghost keys (`hasOnly`), enforces `.size()` limits on every string and array, validates enum values (`gender`, `paceStyle`, `outcome`), and enforces path ID regex `^[a-zA-Z0-9_\-]+$`.
5. **Immutable Terminal Match Records:** Once written, `/matches/{matchId}` records cannot be altered (`allow update: if false`), preserving accurate compatibility statistics.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Write:** `SET /users/u1` with `auth: null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write:** `SET /users/u1` with `auth.uid = 'u1'`, `email_verified = false` -> `PERMISSION_DENIED`.
3. **Cross-User Profile Spoof:** `SET /users/u2` with `auth.uid = 'u1'`, `uid = 'u1'` -> `PERMISSION_DENIED`.
4. **UID Injection in Payload:** `SET /users/u1` with `auth.uid = 'u1'`, `uid = 'u2'` -> `PERMISSION_DENIED`.
5. **Shadow/Ghost Field Injection:** `SET /users/u1` including `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Client-Forged Timestamp:** `SET /users/u1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning (Path Traversal / Oversized ID):** `SET /users/u1/matches/${'a'.repeat(200)}` -> `PERMISSION_DENIED`.
8. **Orphaned Match Record:** `SET /users/u1/matches/m1` when `/users/u1` does not exist -> `PERMISSION_DENIED`.
9. **Unbounded Interests Array Poisoning:** `SET /users/u1` with `interests: ['a', 'b', 'c', 'd', 'e', 'f']` (size > 5) -> `PERMISSION_DENIED`.
10. **Match Score Tampering After Creation:** `UPDATE /users/u1/matches/m1` changing `harmonyScore` to `99` -> `PERMISSION_DENIED`.
11. **List Query Scraping Across Users:** `LIST /users/u2/matches` as `auth.uid = 'u1'` -> `PERMISSION_DENIED`.
12. **Invalid Enum / Oversized String:** `SET /users/u1/friends/f1` with `nickname: 'X'.repeat(500)` or `gender: 'other'` -> `PERMISSION_DENIED`.
