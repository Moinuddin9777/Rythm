# Security Specification & Test Matrix for Rhythm Somatic Journal

## 1. Data Invariants
1. A user profile document `/users/{userId}` can only be read and written by the authenticated owner (`request.auth.uid == userId`).
2. Rhythm cards `/users/{userId}/rhythm_cards/{cardDate}` can only be read, created, updated, or deleted by the user whose UID matches `{userId}`.
3. Sanctuary chat messages `/users/{userId}/messages/{messageId}` can only be read or written by the authenticated owner (`request.auth.uid == userId`).
4. All string fields have strict upper size bounds, and unauthorized or malicious users cannot inspect or mutate another user's journal entries.

## 2. The Dirty Dozen Payloads (Designed to Break Security)
1. **Unauthenticated Read**: Attempting to read `/users/victim_123` with `auth == null`.
2. **Cross-User Profile Read**: Attempting to read `/users/victim_123` with `auth.uid == "attacker_456"`.
3. **Cross-User Profile Update**: Attempting to update `/users/victim_123` with `auth.uid == "attacker_456"`.
4. **Oversized Name Field**: Attempting to write a 10KB string into `name` on `/users/{userId}`.
5. **Cross-User Rhythm Card Read**: Attempting to read `/users/victim_123/rhythm_cards/2026-12-06` with `auth.uid == "attacker_456"`.
6. **Cross-User Rhythm Card Write**: Attempting to write `/users/victim_123/rhythm_cards/2026-12-06` with `auth.uid == "attacker_456"`.
7. **Rhythm Card Date Format Poisoning**: Attempting to save a rhythm card with `date: "not-a-date"`.
8. **Oversized Somatic Notes**: Attempting to save an entry with 50KB string in `somaticMood`.
9. **Cross-User Chat Read**: Attempting to list `/users/victim_123/messages` with `auth.uid == "attacker_456"`.
10. **Cross-User Chat Write**: Attempting to post a message into `/users/victim_123/messages/msg_1` with `auth.uid == "attacker_456"`.
11. **Arbitrary Collection Write**: Attempting to write into `/global_admins/hacker` or undefined collection.
12. **Catch-All Bypass**: Attempting to query `/{document=**}` blanket read.
