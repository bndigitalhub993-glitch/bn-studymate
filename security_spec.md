# Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A user document `/users/{userId}` holds PII (`email`) and is readable/writable strictly by `userId` or a verified admin.
2. Regular users can never self-assign `role: 'admin'` or `plan: 'premium'` on create or update.
3. All student-owned records (`schedules`, `goals`, `checkins`, `focusSessions`, `courses`, `assignments`, `notes`, `jambTopics`, `cbtAttempts`, `blocks`) must match `ownerId == request.auth.uid` on create, read, list, update, and delete.
4. `publicProfiles/{userId}` never stores emails, phones, or private check-in reports; listing requires `discoverable == true || showOnLeaderboards == true || uid == request.auth.uid || isAdmin()`.
5. Group messages and challenges require active group membership (`exists(/databases/$(database)/documents/studyGroups/$(groupId)/members/$(request.auth.uid))`) or admin status.
6. Only verified admins may create/modify/delete `cbtQuestions`, `announcements`, `admins`, or resolve `reports`.
7. Document IDs are hardened with `^[a-zA-Z0-9_\-]+$` and bounded to 128 characters.
8. All timestamps (`createdAt`, `updatedAt`, `joinedAt`) must equal `request.time`.
9. Every string and list field enforces explicit size bounds.
10. Unverified accounts (`email_verified != true`) cannot execute writes or bypass admin email checks.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ role: "admin", plan: "free", ... }` -> DENIED.
2. **Free-to-Premium Bypass**: `PATCH /users/{uid}` modifying `{ plan: "premium" }` -> DENIED.
3. **Spoofed Owner ID**: `POST /schedules/{id}` with `{ ownerId: "otherUserUid", ... }` -> DENIED.
4. **Shadow Ghost Field**: `PATCH /goals/{id}` injecting `{ isVerified: true }` -> DENIED.
5. **Admin Email Spoof (Unverified)**: Auth token `{ email: "bndigitalhub993@gmail.com", email_verified: false }` writing `/announcements/{id}` -> DENIED.
6. **PII Cross-User Read**: `GET /users/victimUid` as `attackerUid` -> DENIED.
7. **Unbounded String Poisoning**: `POST /notes/{id}` with `content` of 50,000 chars -> DENIED.
8. **ID Poisoning**: `POST /goals/bad$id%20with%20spaces...` -> DENIED.
9. **Client Timestamp Forgery**: `POST /checkins/{id}` with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED.
10. **Non-Member Group Post**: `POST /studyGroups/{groupId}/messages/{msgId}` by user absent from `members` subcollection -> DENIED.
11. **Terminal Status Reopen**: `PATCH /partnerships/{id}` transitioning `status: "ended"` back to `"accepted"` by non-admin -> DENIED.
12. **Fake Resource Rights**: `POST /resources/{id}` with `{ rightsConfirmed: false }` -> DENIED.
