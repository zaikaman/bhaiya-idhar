# Bhaiya, Idhar!

**47 black T-shirts. One biryani. Find me.**

![Bhaiya, Idhar! Answer Ravi’s call or open the game menu](docs/gate.jpg)

It’s 11:47 PM. You’ve told the delivery rider you’re wearing black. Unfortunately, you live at an engineering college.

Answer Ravi’s call, move into the light and give him a clue he can use. Each night lasts 30–50 seconds of active play. You have all the time you need to type.

## Run it

Use Node.js 24 and npm. The game uses Canvas 2D. A current Chrome browser supports the full set of optional inputs on compatible devices.

```sh
npm ci
npm run dev
```

Open [Hostel Gate 3](http://127.0.0.1:3000). The dev command starts Vite and the API together. Every mode uses AI by default. If the server has no key, the game automatically uses local matching and replies.

For live vision, copy `.env.example` to `.env` if you don't already have one. Set `AI_API_KEY` and restart the server. The example uses `AI_BASE_URL=https://cheapkeyai.shop/v1` and `AI_MODEL=gemini-3.5-flash-lite`. Restart the server after changing models. Only the Node process reads these variables. Never prefix them with `VITE_`.

## Play

Choose **Answer Call** or press Enter on the cover to start the four-night story. Open **Game Menu** with a tap or Escape for Daily 10, Play as Ravi, Midnight Madness and Rewards & Shop. Use the arrow keys or Tab to browse and Enter to choose.

![Game menu with the four modes and samosa balance](docs/game-menu.jpg)

| What you want | Keyboard | Touch or mouse |
| --- | --- | --- |
| Move | WASD or arrow keys | Tap the street or drag the portrait thumb stick |
| Wave | Hold Space | Hold Wave |
| Both hands up | Hold E | Hold Hands up |
| Dance | Hold Q | Hold Dance |
| Find your student | R | Find me |
| Freeze the moment | F or Enter | Look now! |
| Dictate a clue on supported browsers | Focus Talk and press Space | Tap Talk to start and stop, or hold and release |
| Send a clue | Enter | Send clue |
| Retake for free | Escape while composing | Retake |
| Pause and settings | Escape | Pause |

Use **Toggle poses** if you only have one pointer. **No timer** is available from the question mark at the gate. Pause or tap the eye on a photo for a scene description. The same English and Romanized Hinglish clues work whether typed or chosen from the editable suggestions.

![Pause menu with the controls, settings and your position in the crowd](docs/paused.jpg)

- **The Black T-Shirt Incident** starts with twelve candidates. Try “Black T-shirt” to see why Ravi needs a landmark.
- **The Great Indian Copycat** rewards timing. Hold Wave for two seconds, release, freeze and try “Only one not waving.”
- **Hostel Avengers** adds a mimic, a follower and a friend who claims your landmark. Try doubling back.
- **The Baraat** has three seconds of wedding traffic and five seconds of breathing room. A place and a gesture together are a strong clue.

![Eleven friends copying the player’s wave](docs/copycats.jpg)

While the AI looks, try swatting the fly heading for the biryani. Each swat earns a ₹1 discount on the fictional final bill. The photo, heat and samosa score are unaffected.

Three sent misses or cold rice end a night. Vague clues cost three seconds, no match costs two, and sending Ravi to the wrong person costs five. Win on clue one, two or three for three, two or one samosas. A retry keeps the earlier nights. Completed campaigns have separate best scores for timed, relaxed, live and local play. Camera access is optional throughout.

## Midnight Madness

Finish Night 4 and choose **Midnight Madness** on the receipt. The gate recognises your existing campaign best in this browser. The goal is to get as many deliveries as you can with three lives.

- Each delivery gives you three clues. A third miss or cold rice costs one life. You keep your samosas and face a different crowd on the same pickup.
- Win five in a row on the first clue to recover a life, up to three. Any miss resets the streak. Blocked photos, retakes and failed requests are free.
- One rule applies at first. Pairs begin at pickup three. Every fifth pickup brings three rules and a shorter clock. Check the yellow slip before you start.
- Watch where Rahul goes. Win twice with your hands up by the scooter and he can beat you there. Try a different pose, lure him away or make a run for the postbox. Ravi forgets your tricks when you start over.

**Silent Hostel** turns off poses and the camera. Location clues like “Far left” still work. **Bad Network** gives you four words, so try “Hands up by postbox”. **Hostel Dog** lets you use Biscuit in a clue. In a blackout, step into the light. If an umbrella or auto gets in the way, move or wait for a clear shot.

The best score counts deliveries. Timed and untimed runs have separate records for live and local play. A run with any locally scored clues counts toward the local record. Restarting clears the crowd’s memory. Your records and rewards stay in this browser.

## Daily 10

Everyone gets the same ten orders, portrait street layout and labelled photos for the same world state. The challenge ID combines the UTC date with the rules version. Rahul has a fixed plan for the day. Try the scooter early, but look for his raised hands before you head back there.

Each pickup pays 3, 2, 1 or 0 samosas. Cold rice and a third miss move you on to the next order. Only your first attempt counts. A move, pose or photo starts it. The game saves the street, heat, misses, scores, matching mode and best clue in this browser. Return to Daily 10 after refreshing to resume, even across UTC midnight. Finish the older run to access the new day. The timer setting stays fixed during the attempt. Any locally scored clue marks the entire result Local, even if AI recovers.

After the tenth pickup, preview the score and share or copy it. The best clue stays private unless you check the box. The link opens Daily 10. Practice replays cannot pay again or replace the official score. This is casual comparison. Clearing browser storage or switching profiles resets the limit. With storage disabled, progress lasts only for this page session.

## Rewards

Open **Game Menu → Rewards & Shop** for your rank, achievements and shop. Reputation uses the most deliveries in one run. Prior campaign completions and Midnight records count toward reputation. Only newly earned samosas go into your wallet. Choose a design to buy and equip it. The two alternate covers are still comic panels. Menu art and receipt designs stay outside the rider’s photo.

## Play as Ravi

Work a shift of three calls. Ask up to two follow-ups per caller, then touch a student or press A–L and confirm the handoff. A correct pick pays three samosas if you ask at most once, two if you ask twice. On later calls, one or two friends copy gestures in other rows. Try asking the caller to dance, then ask which row they’re in.

The browser checks your choice against a fixed private target. For AI play, `POST /api/student` accepts only the personality, a preset question, one relevant fact and a request ID. The model picks a line from a set of grounded replies. Both client and server reject unexpected lines. No label, cast index, picture or player selection goes to that service. If a call fails, the browser automatically picks a grounded reply for the same question and tries AI again on the next one. Both AI endpoints share the inference budget.

## What the rider actually sees

The browser runs a 60 Hz TypeScript simulation. Canvas 2D layers a painted backdrop, animated street props, a depth-sorted cast and foreground art. The character rigs use vector paths with separate joints, faces and props. The street caches its stationary artwork and limits backing resolution on high-density displays. The heads-up display is HTML. On **Look now!** an offscreen render freezes the same instant and shuffles A–L under the visible candidates. The game scales the labelled picture to 960 pixels on its longest edge and shows that exact JPEG before submission. The tag map and the identity of your student stay in the browser.

The Express endpoint `POST /api/identify` accepts only `requestId`, `allowedLabels`, `sceneDataUrl` and `clue`. It validates the JPEG with Sharp and sends a single Chat Completions request to the configured external provider. The model returns a set of matching letters. The browser checks that set against its private snapshot. A valid wrong answer stands. Jokes and scorekeeping are local. The game server does not persist clues or images. Leave personal information out of clues.

Live vision can miscount or miss people. After eight seconds, **Stop waiting** returns you to the same photo and draft. The server times out at 24 seconds. If a request fails, times out or returns an invalid answer, the browser automatically checks the same clue locally. If it cannot understand the clue, you can rephrase it for free. The next submission tries AI again. Local matching checks visible poses, negation and distances to landmark edges (1.8 units). It has a smaller vocabulary than the model. It cannot interpret arbitrary prose. Overlapping characters may require a free retake.

**Use camera** loads MediaPipe only after consent. Keep both shoulders in view. Raise one hand to wave or both for hands up.

**To dance**, raise one hand above your shoulder at a time, left–right–left or right–left–right. You can also keep your hands down and sway your shoulders from side to side for three beats. Aim for about half a second per beat. When **Dance** lights up, tap **Look now!** or press F. Keep moving to extend the dance or hold still with your hands down to stop. You have 1.25 seconds after the last beat to freeze the pose.

Tracking runs on your device. Hide only conceals the local preview. Camera off, returning to the gate or leaving the page stops the tracks. No microphone audio, webcam frames or tracking coordinates enter the rider request. MediaPipe may attempt usage telemetry. The production content security policy blocks off-origin browser connections. See [MediaPipe’s notice](public/licenses/MediaPipe-NOTICE.txt).

**Talk** appears after **Look now!** if the browser exposes speech recognition. Start it explicitly and check the editable text before you send. The default language is Indian English. Select **Spoken Hindi** in settings for Hindi. Speech recognition may send audio to the browser vendor’s service, even during local practice. The game API receives only the clue text and game picture with the request ID and label list. Voice replies use an installed English voice when one is available and sound is enabled. If speech is unavailable or blocked, type or pick a suggested clue.

## Build, test and deploy

```sh
npm test
npm run build
npm start
```

For browser tests leave the server running and run `npm run test:browser` in a second terminal with Chrome installed. Override `GAME_URL` to test a different local port. The tests use local practice or intercepted responses and do not spend provider credits. See [playtest notes](docs/verification.md) for the separate live run.

Deploy the repository as a Node web service with HTTPS, including the server and runtime dependencies. A static upload of `dist` alone cannot run the game API. Use `npm ci --include=dev && npm run build` for the build and `npm start` for the service. Supply the three AI variables through the host’s secret settings. Set `PORT` if the host requires it. Keep the original Host header through the reverse proxy. Allow requests up to 1 MB and an upstream timeout above 26 seconds.

`GET /api/status` reports whether vision is configured. Test a real clue in a fresh browser after deployment. Verify the camera permission flow over HTTPS. Keep provider spending limits enabled. The server allows four simultaneous inferences, 24 requests per client per minute and 500 provider calls per process lifetime by default. Set `CALL_LIMIT` for a smaller budget. The process counters reset on restart. A proxy may share one IP budget across users. Use shared rate limiting for multiple replicas.

## Credits

The cover, Daily 10 illustration, Midnight Madness chase panel and gate background were created with OpenAI image generation using the selected comic panel as art direction. The [menu and pose portraits](docs/illustrations.md) use the cover as a style reference. The playable cast, signs, street markings, props, dust, paper grain and effects are drawn in code. The score and cues use Web Audio. The client uses Lucide, Bangers, Comic Neue, Khand, Kalam, IBM Plex Mono and MediaPipe Tasks Vision. The [Pose Landmarker Lite model](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) is bundled for on-device controls. Third-party notices and font licenses are in [public/licenses](public/licenses).
