# CreatorBio Firestore Security Specification

## 1. Data Invariants

1. **Identity Isolation**: Private account email lives strictly in `users/{userId}` and is readable/writable only by `request.auth.uid == userId`. No PII is stored in `profiles/{profileId}`.
2. **Ownership**: A creator can create, update, or delete only their own `profiles/{uid}`, `links`, `products`, and `usernames` mapping.
3. **Unique Usernames**: `usernames/{username}` must match `^[a-z0-9][a-z0-9-]{2,29}$`, reference the owner's `profile_id`, and be created only when `profiles/{uid}` exists after the batch.
4. **Public Bio Visibility**: Non-owners can `get` a profile only when `is_public == true`, and can `list` links/products only when `is_active == true` AND the parent profile is public.
5. **Strict Counter Increments**: Public visitors can only increment `click_count` (on active links/products), `viewsTotal`/`clicksTotal`/`productClicksTotal` (on `stats/summary`), or `views` (on `dailyViews/{YYYY-MM-DD}`) by exactly `+1` on public profiles.
6. **Temporal & Structural Integrity**: `createdAt` and `updatedAt` must match `request.time` on owner writes. All strings and arrays (`socials <= 9`) enforce strict max lengths.

## 2. The "Dirty Dozen" Attack Payloads

1. **PII Read Leak**: Non-owner tries `get /users/victimUid` -> `PERMISSION_DENIED`.
2. **Spoofed Profile Owner**: Attacker creates `/profiles/victimUid` with `{ id: "victimUid" }` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Owner creates `/profiles/uid` with extra `{ isAdmin: true }` -> `PERMISSION_DENIED`.
4. **Invalid Username Poisoning**: Attacker creates `/usernames/BAD!NAME__too_long_string_...` -> `PERMISSION_DENIED`.
5. **Username Hijack**: Attacker tries to delete or overwrite `/usernames/taken` owned by another UID -> `PERMISSION_DENIED`.
6. **Unbounded Socials Array**: Owner updates `socials` with 10+ entries -> `PERMISSION_DENIED`.
7. **Orphaned Link Creation**: Signed-in user creates `/profiles/victimUid/links/link1` with `{ profile_id: "victimUid" }` -> `PERMISSION_DENIED`.
8. **Private Profile Leak**: Visitor tries `get /profiles/hiddenUid` where `is_public: false` -> `PERMISSION_DENIED`.
9. **Counter Manipulation**: Visitor updates `links/l1` with `{ click_count: 99999 }` instead of `existing + 1` -> `PERMISSION_DENIED`.
10. **Public Link Tampering**: Visitor updates `links/l1` changing `url` to `https://phishing.example` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp**: Owner creates a link with `createdAt: new Date("2020-01-01")` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
12. **Blanket User List**: Signed-in user tries `list /users` -> `PERMISSION_DENIED`.
