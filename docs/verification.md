# Gate 3 playtest notes

## Midnight Madness

The local demo in `demo/Midnight-Madness.mp4` runs for 58 seconds. It starts with an existing campaign completion and a fixed random seed. A black T-shirt matches twelve, two scooter pickups teach Rahul the tactic, and a four-word postbox clue wins after the scooter matches two. The recording uses the game’s local matcher and sound effects.

The automated simulation checks each modifier and compatible pair and triple for a walkable, visible, location-only solution in portrait and landscape. It also covers the fifth pickup after a lost life, the three-life cap, recovery, game over, moving landmarks and hidden candidates. The browser suite includes campaign unlock, old saves, the scooter trap, editable and dictated clues, a delayed request, cancellation, a 429 retry and separate local records.

### Does switching landmarks help?

For 400 seeds in both orientations, the simulator started pickup three after two successful hands-up scooter tactics. It walked toward the inside edge of each landmark for 168 ticks, then held both hands up for eight ticks before taking a photo. Each comparison used two copies of the same starting scene.

| Local clue | Wins | Sent misses | Free retakes |
| --- | ---: | ---: | ---: |
| Hands up by scooter | 21 | 662 | 117 |
| Hands up by postbox | 749 | 25 | 26 |

This measures two fixed paths and timings. Players can time a shot differently. The trial does not measure human enjoyment or live model accuracy.

A separate live smoke test sent two requests from a locally served production build. “Black T-shirt” matched twelve in 12.2 seconds and “Both hands up” matched the player in 6.2 seconds. Both returned HTTP 200. A hosted smoke test and an uncoached session with campaign finishers are still outstanding.

## Gemini 3.5 Flash Lite trial

After an initial 24-second timeout, seven full-size calls completed in a median 9.9 seconds. Seven smaller test pictures took a median 5.0 seconds. Both batches matched five sole non-wavers, all twelve black shirts and the student beside the yellow scooter. The smaller-photo trial used a separate resize script and one request used minimal reasoning. The game uses the provider default and exports a JPEG with a 960-pixel longest edge. Two new browser trials of “Both hands up” on desktop and emulated phone each took about eight seconds and identified the right player. Latency and accuracy can vary.

## Recorded live run with gpt-6-luna

A locally served production build completed the four nights using the configured external model. The browser recording is 88 seconds after cutting waits, with an original music track and captions added in editing. The video labels shortened AI waits. All player movements, clues and model replies come from gameplay. The local demo is `demo/Bhaiya-Idhar-Comic.mp4`. A separate 23.6-second recording from a later build, `demo/Gate-3-Opening.mp4`, shows the revised crowd reveal and the fly mini-game. Both are excluded from Git.

| Night | What happened |
| --- | --- |
| 1 | “Black T-shirt” matched twelve. The player moved alongside the parked scooter. “Yellow scooter ke paas” matched the player. |
| 2 | Eleven students copied a wave. The player dropped their arm and froze the picture. “I'm the only one not waving” matched only the player. |
| 3 | The player moved to the center and danced before Rahul could copy. |
| 4 | After the wedding party passed, the player raised both hands by the postbox. Ravi found the right student. |

The receipt showed five clues sent and **11 of 12 samosas**. None of these answers were fixtures or local overrides.

## Other live checks

With the comic renderer, the live provider returned the sole non-waver in four of five shuffled pictures. In the other attempt it included one extra student. Successful calls in that batch took 11–16 seconds. Before increasing the separation and contrast of the waving hands, three of five trials returned the sole non-waver, one included extra matches and one hit the test harness’s 20-second timeout.

The server allows 24 seconds, with the option to stop waiting after eight. During a separate live campaign the first scooter request timed out. Retrying the same shot found the player without using another clue. On Night 3 of that second run Ravi chose a roommate. The game kept the result, deducted five seconds and offered another attempt.

## Repeatable checks

Run `npm test` for the local simulation, poses, spawn safety, movement limits, basic clue interpretation, real JPEG validation, provider envelope and strict response parsing. Run `npm run test:browser` with the game open on the default local server to exercise these flows in headless Chrome.

- Keyboard campaign with an intentional miss, pause, a 15-second frozen shot, receipt and replay.
- Emulated phone campaign using the toggle setting and editable quick clues.
- Simulated camera landmarks for alternating arms and shoulder sways, the dancing clue on a frozen frame, keyboard override and camera shutdown. Unit tests cover movement timing, tracking gaps, distance and jitter.
- Mocked camera denial, invalid clues, repeated Enter, rate limiting, invalid or mismatched replies, a response while paused, an abandoned request and explicit local recovery.
- Synthetic microphone tests covering English/Hindi settings, holding or tapping Talk, editable transcripts, blocked access, cancellation, stale recognizer events and the four-field request. A keyboard fly swat was also checked against the frozen picture.
- Reduced motion and relaxed play, three misses and a retry on each night, with earlier scores preserved.
- Pause menu alignment, tap-to-toggle instructions, locked timer and dialog fit at 1536 × 730, 844 × 390, 568 × 320, 390 × 844 and 320 × 720.
- Multi-touch capture, an orientation change with a frozen image, simulated tab hiding and visible button bounds at 1920 × 1080, 1366 × 768, 844 × 390, 390 × 844, 360 × 800 and 320 × 720. Portrait checks also verify clearance between the thumbstick and Find me.

The clean install, production build, automated Node tests and browser checks passed locally. A simulated video device successfully initialized the local MediaPipe runtime and released its tracks. Production policy blocked the runtime's external metrics request. Without a key the service reported vision disabled and rejected inference requests. The tracked files and generated build were checked for the configured secret.

## Rendering checks

Three-second waves in headless desktop Chrome averaged roughly 56 fps at 1366 × 768 and 60 fps at 1920 × 1080 and an emulated 390 × 844 display. These are brief measurements on one computer. The title, street and photo controls also fit in ten viewport sizes from 320 × 720 to 1920 × 1080.

## Still to check on real devices

A physical webcam, microphone accuracy, installed spoken replies, hardware phone keyboard, sustained frame rate on low-end phones and a fresh human playtest remain unverified. There is no public game deployment or Devpost submission in these checks. Before sharing a hosted URL, verify HTTPS, refresh the page in a clean browser and play a live clue through that host.
