import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules includes global default-deny safety net and rules_version 2', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has a matching rule block', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 18);
  const requiredSegments = [
    'users/{userId}',
    'private/{docId}',
    'usernames/{username}',
    'friendRequests/{requestId}',
    'friendships/{friendshipId}',
    'teams/{teamId}',
    'teamMembers/{memberId}',
    'matches/{matchId}',
    'matchParticipants/{participantId}',
    'trainingSessions/{sessionId}',
    'exerciseRecords/{recordId}',
    'competitiveRatings/{userId}',
    'leaderboardSnapshots/{snapshotId}',
    'challenges/{challengeId}',
    'challengeProgress/{progressId}',
    'notifications/{notificationId}',
    'reports/{reportId}',
    'blocks/{blockId}'
  ];
  for (const seg of requiredSegments) {
    assert.ok(rules.includes(seg), `Missing rule block for ${seg}`);
  }
});

test('competitiveRatings and matches prevent direct client rating or winner tampering', () => {
  assert.match(rules, /match \/competitiveRatings\/\{userId\}[\s\S]*allow update: if isAdmin\(\);/);
  assert.match(rules, /match \/matches\/\{matchId\}[\s\S]*allow create, update, delete: if isAdmin\(\);/);
  assert.match(rules, /data\.rating == 1000/);
  assert.match(rules, /data\.league == 'Bronze'/);
});

test('users profile rules allow free profiles without monetization fields and block privilege tampering', () => {
  assert.match(rules, /\(!\('isPremium' in incoming\(\)\) \|\| incoming\(\)\.isPremium == false\)/);
  assert.match(rules, /\(!\('unlockedWorkouts' in incoming\(\)\) \|\| incoming\(\)\.unlockedWorkouts\.size\(\) == 0\)/);
  const usersMatch = rules.match(/match \/users\/\{userId\}[\s\S]*?allow delete:/);
  assert.ok(usersMatch, 'users block should exist');
  assert.equal(/affectedKeys\(\)\.hasOnly\(\[[\s\S]*?'isPremium'/.test(usersMatch[0]), false);
  assert.equal(/affectedKeys\(\)\.hasOnly\(\[[\s\S]*?'unlockedWorkouts'/.test(usersMatch[0]), false);
  assert.equal(/affectedKeys\(\)\.hasOnly\(\[[\s\S]*?'accountStatus'/.test(usersMatch[0]), false);
});

test('manual training sessions cannot set verified=true or be newly created', () => {
  assert.match(rules, /\(data\.mode == 'camera_verified' \|\| data\.verified == false\)/);
  assert.match(rules, /incoming\(\)\.mode == 'camera_verified'/);
});

test('no blanket allow list: if isSignedIn() rules exist', () => {
  assert.equal(/allow\s+list:\s*if\s*isSignedIn\(\)\s*;/.test(rules), false);
});

test('teams and friendships enforce private read scoping and atomic relational proofs', () => {
  assert.match(rules, /match \/teams\/\{teamId\}[\s\S]*?isTeamMember\(teamId\)/);
  assert.match(rules, /match \/teams\/\{teamId\}[\s\S]*?existsAfter\(\/databases\/\$\(database\)\/documents\/teamMembers\//);
  assert.match(rules, /match \/teams\/\{teamId\}[\s\S]*?!existsAfter\(\/databases\/\$\(database\)\/documents\/teamMembers\//);
  assert.match(rules, /match \/teamMembers\/\{memberId\}[\s\S]*?isTeamMember\(existing\(\)\.teamId\)/);
  assert.match(rules, /match \/friendships\/\{friendshipId\}[\s\S]*?isAcceptedFriendRequest\(/);
  assert.match(rules, /requestId == incoming\(\)\.fromUid \+ '_' \+ incoming\(\)\.toUid/);
  assert.match(rules, /recordId == incoming\(\)\.uid \+ '_' \+ incoming\(\)\.exercise/);
  assert.match(rules, /progressId == incoming\(\)\.uid \+ '_' \+ incoming\(\)\.challengeId/);
  assert.match(rules, /incoming\(\)\.totalSessions >= existing\(\)\.totalSessions/);
});

test('firestore.indexes.json declares composite indexes for ordered and paginated queries', () => {
  const indexesConfig = JSON.parse(fs.readFileSync('firestore.indexes.json', 'utf8'));
  const groups = indexesConfig.indexes.map((idx: { collectionGroup: string }) => idx.collectionGroup);
  assert.ok(groups.includes('trainingSessions'));
  assert.ok(groups.includes('notifications'));
  assert.ok(groups.includes('friendRequests'));
  assert.ok(groups.includes('teams'));
});

test('users profile rules allow optional validated preferredTheme enum per account', () => {
  assert.match(rules, /\(!\('preferredTheme' in data\) \|\| data\.preferredTheme in \['winter', 'sakura', 'sunset', 'light', 'classic'\]\)/);
  const usersMatch = rules.match(/match \/users\/\{userId\}[\s\S]*?allow delete:/);
  assert.ok(usersMatch);
  assert.match(usersMatch[0], /affectedKeys\(\)\.hasOnly\(\[[\s\S]*?'preferredTheme'/);
  assert.deepEqual(blueprint.entities.UserProfile.properties.preferredTheme.enum, [
    'winter',
    'sakura',
    'sunset',
    'light',
    'classic',
  ]);
});


