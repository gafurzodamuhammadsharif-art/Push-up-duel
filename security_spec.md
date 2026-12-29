# Security Specification — PUSH-UP DUEL

## 1. Data Invariants
1. **No PII Exposure**: Email addresses live exclusively in `/users/{userId}/private/info` and are readable only by the owner or an admin.
2. **Unique Usernames**: `/usernames/{username}` cannot be overwritten or stolen by another `uid`.
3. **Rating Integrity**: Clients can only initialize `/competitiveRatings/{userId}` at `rating == 1000, league == 'Bronze', wins == 0, losses == 0, draws == 0, matchesPlayed == 0`. Clients can never update or delete `competitiveRatings` or verified `matches` outcomes.
4. **Training Verification Separation**: Client-written `trainingSessions` cannot spoof competitive match ratings; manual entries must have `verified == false` when `mode == 'manual'`.
5. **Social & Youth Safety**: Friend requests, blocks, and reports enforce `fromUid == request.auth.uid` / `blockerUid == request.auth.uid` / `reporterUid == request.auth.uid`. Youth accounts (`ageGroup == 'youth'`) restrict public profile discovery in application logic and privacy defaults.
6. **Immutable Audit Fields**: `uid`, `createdAt`, `fromUid`, `ownerUid` cannot be mutated after creation, and timestamps must equal `request.time`.
7. **No Client-Delegated List Queries**: Every `allow list` rule evaluates `resource.data` against `request.auth.uid` or explicit public visibility flags.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. Shadow Update on `/users/{uid}` adding `isAdmin: true`.
2. Reading `/users/{otherUid}/private/info` as a non-owner.
3. Claiming `/usernames/taken_name` with `uid != request.auth.uid`.
4. Creating `/competitiveRatings/{uid}` with `rating: 9999` and `league: 'Legend'`.
5. Updating `/competitiveRatings/{uid}` to increase `wins` or `rating`.
6. Creating `/trainingSessions/{id}` with `mode: 'manual'` and `verified: true`.
7. Creating `/trainingSessions/{id}` for `uid: otherUser`.
8. Updating a completed `/friendRequests/{id}` from `rejected` back to `pending`.
9. Listing `/friendRequests` without scoping to `fromUid == auth.uid || toUid == auth.uid`.
10. Creating `/matches/{id}` with `status: 'completed'` and `winnerUid: auth.uid`.
11. Creating `/reports/{id}` with `status: 'reviewed'` or `reporterUid != auth.uid`.
12. Deleting another user's `/blocks/{id}` or `/notifications/{id}`.
