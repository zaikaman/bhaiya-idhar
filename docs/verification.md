# Gate 3 playtest notes

## Recorded live run

A locally served production build completed the four nights using the configured external model. The browser recording is 88 seconds after cutting waits, with an original music track and captions added in editing. The wave, release, photo, request and handoff run continuously. The demo is kept locally for the builder to review before publishing.

| Night | What happened |
| --- | --- |
| 1 | “Black T-shirt” matched twelve. The player moved alongside the parked scooter. “Yellow scooter ke paas” matched the player. |
| 2 | Eleven students copied a wave. The player dropped their arm and froze the picture. “I'm the only one not waving” matched only the player. |
| 3 | The player stepped into the circle and danced before Rahul could copy. |
| 4 | After the wedding party passed, the player raised both hands by the postbox. Ravi found the right student. |

The receipt showed five clues sent and **11 of 12 samosas**. None of these answers were fixtures or local overrides.

## Other live checks

Five separately shuffled copycat captures returned the sole non-waver five times. The successful calls took roughly 6–19 seconds. An early eight-second timeout discarded a slower group response. The final server deadline is 24 seconds, with the option to stop waiting after eight.

The model picked groups for the gate and the tea stall, returned an empty set for dancing at the gate when nobody danced and picked the correct student next to the yellow scooter. Counts can vary. In an earlier run the black-shirt clue matched nine instead of twelve. The game accepted that result as ambiguous. An earlier third-night attempt also produced an overlap warning when the friends crowded together by the postbox.

## Repeatable checks

Run `npm test` for the local simulation, poses, spawn safety, movement limits, basic clue interpretation, real JPEG validation, provider envelope and strict response parsing. Run `npm run test:browser` with the game open on the default local server to exercise these flows in headless Chrome.

- Keyboard campaign with an intentional miss, pause, a 15-second frozen shot, receipt and replay.
- Emulated phone campaign using the toggle setting and editable quick clues.
- Mocked camera denial, invalid clues, repeated Enter, rate limiting, invalid or mismatched replies, a response while paused, an abandoned request and explicit local recovery.
- Reduced motion and relaxed play, three misses and a retry on each night, with earlier scores preserved.
- Multi-touch capture, an orientation change with a frozen image, simulated tab hiding and visible button bounds at 1920 × 1080, 1366 × 768, 844 × 390, 390 × 844 and 360 × 800.

The clean install, production build, nine automated Node tests and browser checks passed locally. A simulated video device successfully initialized the local MediaPipe runtime and released its tracks. Production policy blocked the runtime's external metrics request. Without a key the service reported vision disabled and rejected inference requests. The tracked files and generated build were checked for the configured secret.

## Still to check on real devices

A physical webcam, hardware phone keyboard, sustained frame rate on low-end phones and a fresh human playtest remain unverified. There is no public game deployment or Devpost submission in these checks. Before sharing a hosted URL, verify HTTPS, refresh the page in a clean browser and play a live clue through that host.

