# Security Specification — 90 Day Learning Command Center

## 1. Data Invariants
1. Every document under `/users/{uid}` and its subcollections (`dailyProgress`, `notes`, `flashcards`, `resources`, `projects`, `focusSessions`, `internships`, `weeklyReviews`) belongs exclusively to `{uid}`.
2. No user can read, list, create, update, or delete another user's documents.
3. Every subcollection write requires the parent `/users/{uid}` document to exist (Master Gate), except when atomically created or after `/users/{uid}` creation.
4. All document IDs (`uid`, `dayId`, `noteId`, `cardId`, `resourceId`, `projectId`, `sessionId`, `appId`, `reviewId`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 characters.
5. `ownerId` / `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time` (server timestamps).
6. All strings and arrays have strict upper bounds to prevent storage exhaustion.
7. Ghost/shadow fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user read**: Authenticated User A attempts `get(/users/userB/notes/note-1)`.
2. **Cross-user list**: Authenticated User A attempts `list(/users/userB/dailyProgress)`.
3. **Unverified email write**: Authenticated user with `email_verified: false` attempts to create `/users/userA`.
4. **UID Spoofing on create**: User A creates `/users/userA/notes/n1` with `ownerId: "userB"`.
5. **Shadow/Ghost Field injection**: User A creates `/users/userA` with `{ ..., isAdmin: true }`.
6. **Immutable field tampering**: User A updates `/users/userA/notes/n1` changing `createdAt` or `ownerId`.
7. **Client timestamp forgery**: User A creates `/users/userA/focusSessions/f1` with a past client timestamp instead of `request.time`.
8. **ID Poisoning**: User A creates `/users/userA/notes/../../../etc/passwd` or a 500-char document ID.
9. **Oversized payload**: User A creates `/users/userA/notes/n1` with `content` > 15,000 chars.
10. **Invalid Enum**: User A updates `/users/userA` with `learningTrack: "hacking-random"`.
11. **Out-of-bounds Day Number**: User A creates `/users/userA/dailyProgress/day-999` with `dayNumber: 999`.
12. **Unbounded Array**: User A creates `/users/userA/dailyProgress/day-1` with `completedTasks` having 50 items (> 20 max).
