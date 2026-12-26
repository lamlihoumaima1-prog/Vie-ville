# AMIGO Local — Security Specification & Dirty Dozen Tests

## 1. Data Invariants
1. **Default Deny**: Unmatched Firestore paths are denied for both reads and writes.
2. **PII Isolation**: User email addresses and private phone records live strictly inside `/users/{userId}/private/profile`, readable and writable only by the verified owner (`request.auth.uid == userId`).
3. **Public Profile Hygiene**: `/users/{userId}` contains only non-PII fields (`uid`, `displayName`, location, timestamps).
4. **Verified Ownership on Writes**: All creates, updates, and deletes on `/posts/{postId}` and `/users/**` require `request.auth != null && request.auth.token.email_verified == true`.
5. **Immutable Identity & Timestamps**: `uid`, `authorId`, and `createdAt` cannot be modified after creation. All `createdAt` and `updatedAt` fields must equal `request.time`.
6. **Public Feed Read Boundary**: Unauthenticated visitors may browse `/posts` freely as required by the specification, constrained on `allow list` by `resource.data.isPublic == true`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Post Create**: `authorId: "other-user-uid"` while signed in as `alice`.
2. **Shadow Field Injection on Post Create**: Adding `isVerified: true` or `role: "admin"` to `/posts/{postId}`.
3. **Shadow Field Injection on Private Profile**: Adding `isAdmin: true` to `/users/alice/private/profile`.
4. **Cross-User PII Read**: `bob` reading `/users/alice/private/profile`.
5. **Cross-User Post Update**: `bob` updating a post where `existing().authorId == "alice"`.
6. **Cross-User Post Delete**: `bob` deleting a post where `existing().authorId == "alice"`.
7. **Unverified Email Write**: Signed-in user with `email_verified: false` creating a post.
8. **Client-Forged Timestamp**: Setting `createdAt` to a past/future client timestamp instead of `request.time`.
9. **Immutable Owner Rewrite**: Updating `authorId` or `createdAt` on an existing post.
10. **Invalid Category Enum**: Setting `category: "hacking"` on `/posts/{postId}`.
11. **Resource Poisoning / Oversized Text**: `description` with length > 1200 chars or `postId` > 128 chars with invalid characters.
12. **Private Listing Leak**: Creating or updating a post with `isPublic: false` so it bypasses the public feed contract, or attempting `list` without matching `isPublic == true`.

## 3. Red Team Audit Checklist
- Identity Spoofing: Blocked via `incoming().authorId == request.auth.uid` and `incoming().uid == userId`.
- Value Poisoning: `isValidPost(incoming())`, `isValidPublicProfile(incoming(), userId)`, and `isValidPrivateProfile(incoming(), userId)` wrap both `create` and `update` operations.
- Shadow Updates: Enforced via `keys().hasAll(...)`, `keys().hasOnly(...)`, and `diff(existing()).affectedKeys().hasOnly(...)`.
- Email Spoofing: Verified via `request.auth.token.email_verified == true`.
- Path Variable Poisoning: `isValidId()` applied on all single-document `get`, `create`, `update`, and `delete` operations.
- PII Blanket Reads: `/users/{userId}/private/{docId}` has no blanket `isSignedIn()` read; strictly `isOwner(userId)`.
- Query Trust: `allow list` on `/posts` evaluates `resource.data.isPublic == true` explicitly.
