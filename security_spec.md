# Security Specification — Infernal Delver Global Leaderboard

## 1. Data Invariants
1. **Default Deny**: All paths other than `/highScores/{scoreId}` deny read and write access (`allow read, write: if false`).
2. **Append-Only Integrity**: Global high score documents are strictly immutable after creation (`allow update: if false; allow delete: if false;`). No player can edit or erase another player's score.
3. **Strict Schema Enforcement**: Every `/highScores/{scoreId}` creation must contain all and only `['name', 'score', 'level', 'date', 'createdAt']`.
4. **Input & Value Bounds**:
   - `scoreId`: Alphanumeric/underscore/hyphen string, max 128 chars (`^[a-zA-Z0-9_\-]+$`).
   - `name`: Uppercase alphanumeric string, 1–6 chars (`^[A-Z0-9]{1,6}$`).
   - `score`: Integer between `10` and `9999999`.
   - `level`: Integer between `1` and `999`.
   - `date`: Exact `YYYY-MM-DD` string (`size() == 10`).
   - `createdAt`: Must strictly equal Firestore server `request.time`.
5. **Bounded List Queries**: `allow list` requires `existing().score is int && existing().score > 0 && request.query.limit <= 25`, preventing unbounded collection scraping.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection**: Create `/highScores/run_1` with valid fields plus `"isVerified": true`.
2. **Missing Required Field**: Create `/highScores/run_2` omitting `createdAt` or `level`.
3. **Client-Spoofed Timestamp**: Create `/highScores/run_3` with a client-supplied past timestamp instead of `serverTimestamp()`.
4. **Oversized Initials (DoW / XSS)**: Create `/highScores/run_4` with `name: "<script>alert(1)</script>"` or 500-char string.
5. **Empty Initials**: Create `/highScores/run_5` with `name: ""`.
6. **Negative / Zero Score**: Create `/highScores/run_6` with `score: 0` or `score: -500`.
7. **Overflow / Float Score**: Create `/highScores/run_7` with `score: 9999999999` or `score: 1234.56` or `score: "9999"`.
8. **Invalid Level**: Create `/highScores/run_8` with `level: 0` or `level: 5000`.
9. **Malformed Date**: Create `/highScores/run_9` with `date: "yesterday"` or 1KB string.
10. **ID Poisoning**: Create `/highScores/` with a 200-char or special-character document ID.
11. **Unauthorized Update (Score Tampering)**: Update an existing `/highScores/run_1` to change `score` or `name`.
12. **Unauthorized Delete / Unbounded Scrape**: Delete `/highScores/run_1`, write to `/admins/hacker`, or list `/highScores` with `limit(1000)` or without `where('score', '>', 0)`.
