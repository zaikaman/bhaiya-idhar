# Bhaiya, Idhar!

**[Play now](https://bhaiya-idhar.vercel.app/) · [Daily 10](https://bhaiya-idhar.vercel.app/#daily) · [AI vision](#how-the-ai-works) · [Watch the demo](https://www.youtube.com/watch?v=MT6B-9TYpGQ)**

It’s 11:47 PM. The map pin got Ravi, your delivery rider, to Hostel Gate 3. You told him you’re wearing a black T-shirt. Unfortunately, you live at an engineering college.

[![Bhaiya, Idhar! Answer Ravi’s call at Gate 3 to play](docs/gate.jpg)](https://bhaiya-idhar.vercel.app/)

**You have three clues to get your biryani before it goes cold.** Move, wave or dance, then tell Ravi where to look. The AI sees a picture of the street and your words. Your eleven hungry friends see a chance at dinner.

Built for **LARPATHON**. Play on a phone or computer. You can wave on camera and speak your clue, or play entirely by keyboard or touch.

## Try the worst possible clue

1. Choose **Answer Call**. Tap **Look now!** and send **“Black T-shirt”**.
2. Count the volunteers. In our live run, [Ravi found all twelve](docs/twelve-matches.jpg). *“Excellent. I’ll cut the egg into twelve.”*
3. Hold **Hands up** (E), tap **Look now!** (F) and send **“Both hands up”**. That narrowed twelve matches to one.

Prefer a landmark? Walk to the yellow scooter and try **“Yellow scooter ke paas”** (“near the yellow scooter”). The clock stops while you type and while Ravi looks. Retakes are free.

## You’re Ravi. Who gets the biryani?

The caller says **“Only one not waving.”** Pick a letter from the exact picture the live model received on Night 2.

![Twelve students at Gate 3, labelled A through L. Eleven are waving and one has both arms down.](docs/ravi-view.jpg)

<details>
<summary><strong>Reveal Ravi’s answer</strong></summary>

**F**, second from the left in the middle row. The live model returned `{"matches":["F"]}`. The game checked the letter and supplied the punchline.

![Ravi approaches the lone student with both arms down. His speech bubble reads “The one who resigned from the flash mob!”](docs/handoff.jpg)

To pull this off, hold **Wave** until everyone copies you. Let go, wait a beat and tap **Look now!** while their hands are still up. You’ve turned eleven copycats into a clue.

</details>

## How the AI works

**Ravi has to find everyone who fits your clue.** A model forced to pick one person could get lucky with “Black T-shirt”. Asking for every match makes you the puzzle designer. You have to set up a scene with exactly one answer.

1. **Freeze the street.** A [60 Hz TypeScript simulation](src/game.ts) drives the crowd. [Canvas 2D](src/world.ts) draws the same instant without the **YOU** marker. The game [labels visible students](src/scene.ts) with shuffled letters and previews the exact JPEG, 960 pixels on its longest side. [Clue checks](src/contract.ts) block direct letter requests.
2. **Read the picture.** [`POST /api/identify`](server/vision.ts) accepts only the JPEG, clue, allowed letters and request ID. Express validates the image with Sharp and sends the picture, clue and letters to a vision model in one Chat Completions call. The [example configuration](.env.example) uses **Gemini 3.5 Flash Lite**. Clues can mix English and Romanized Hindi.
3. **Check the handoff.** The [browser](src/main.ts) keeps the answer key. Only a single match on your student wins. A valid wrong guess stands. On the clock, no match costs two seconds, several matches cost three and sending Ravi to the wrong person costs five.

While Ravi thinks, **swat flies** to knock ₹1 each off the fictional bill. Your photo, heat and score stay put.

You can also wave at your webcam and speak the clue. [MediaPipe](src/webcam.ts) tracks your hands and shoulders on-device. The [pose detector](src/cameraPose.ts) makes your illustrated student copy you. Your camera footage stays on your device.

<details>
<summary><strong>What happens when vision fails?</strong></summary>

After eight seconds, **Stop waiting** takes you back to the same photo and draft. The server cuts off vision requests at 24 seconds. A missing key, failed request or invalid reply triggers [local matching](src/local.ts) on the frozen scene. It understands common gestures, landmarks, directions and negation. If it can’t parse your clue, rephrase for free. A configured server tries AI again on the next clue.

Local scoring marks the run **Local**. Story and Midnight Madness keep separate bests for live and local play, timed and untimed.

In an [earlier four-night playtest](docs/verification.md#recorded-live-run-with-gpt-6-luna), gpt-6-luna delivered all four orders in five clues for **11/12 samosas**. The [test notes](docs/verification.md) also cover miscounts, timeouts and separate Gemini trials.

</details>

## Four ways to play

### Story mode

**Answer Call** starts four nights. Win on clue one, two or three for **3, 2 or 1 samosas**. Three misses or cold rice end the night. Retry it and keep your earlier wins.

| Night | Heat | What changes at Gate 3 |
| --- | --- | --- |
| The Black T-Shirt Incident | 50s | Twelve black shirts. Find a landmark or strike a pose. |
| The Great Indian Copycat | 40s | Eleven friends [copy your wave](docs/copycats.jpg). They’re a little slow to stop. |
| Hostel Avengers | 35s | Rahul mimics you, Bunty follows you and Aman steals your spot. Double back. |
| The Baraat | 30s | A wedding procession crosses for three seconds out of every eight. Catch the gap and combine a pose with a place. |

Open the [Game Menu](docs/game-menu.jpg) at the gate for the other modes and **Rewards & Shop**.

<p align="center">
  <img src="docs/daily-10.jpg" width="31%" alt="Daily 10 opens with a Photocopy Shop challenge">
  <img src="docs/ravi-shift.jpg" width="31%" alt="Playing as Ravi, asking the exam topper to dance to identify them">
  <img src="docs/midnight-madness.jpg" width="31%" alt="Midnight Madness starts with three lives and a warning about Rahul">
</p>

### [Daily 10](https://bhaiya-idhar.vercel.app/#daily)

Everyone gets the same ten pickups, portrait layout and traps each UTC day. Aim for **30 samosas**. Resume in the same browser, even past midnight. Only the first run counts. Practice replays are unlimited. Share or copy your score with a challenge link. Your best clue stays private unless you include it.

### Play as Ravi

Work a shift of three calls with two follow-up questions per caller. Ask them to dance. If a roommate joins in, ask which row they’re in. Tap a student or press **A–L** and confirm the handoff. A correct delivery pays three samosas with at most one follow-up, two if you use both.

The [caller’s identity](src/rider.ts) stays fixed in the browser. [`POST /api/student`](server/student.ts) gives the model a personality, a preset question and one true fact. It picks from [lines that fit the scene](src/caller.ts). Even the hostel poet has to tell the truth.

### Midnight Madness

Finish Night 4 to unlock endless pickups. Three misses or cold rice cost one of your **three lives**. Five first-clue wins in a row restore one. Win twice with both hands up by the scooter and Rahul might be waiting there with both hands up on your next order.

The game draws from [12 street rules](src/rules.ts). They come in pairs from pickup three and in triples every fifth pickup. **Bad Network** gives you four words. **Silent Hostel** bans gestures. **Power Cut** forces you into the light. Dodge umbrellas and autos, or use Biscuit, the hostel dog, as a moving landmark.

<details>
<summary><strong>How the game checks that a street is playable</strong></summary>

The [level generator](src/madness.ts) walks a simulated player through each candidate layout in portrait and landscape. It checks whether a location clue alone can single you out in a clear photo.

In a [local simulation of Rahul’s scooter trap](docs/verification.md#does-switching-landmarks-help), repeating the scooter route won **21 of 800** attempts. Switching to the postbox won **749 of 800** using the same timing. Both routes used the same hands-up pose and the local matcher.

</details>

## Rewards & Shop

Spend samosas on alternate covers and receipts. Your highest delivery count in one run sets your rank, from **Hungry Fresher** to **Ravi’s Best Friend**. Of the [six achievements](src/progress.ts), two are worth trying on your first night.

- **Wrong Number** — Match all twelve students with one clue.
- **Professional LARPer** — Strike a pose on camera and dictate the winning clue.

Your wallet, unlocks and records stay in this browser.

## Controls and accessibility

| Action | Keyboard | Touch or mouse |
| --- | --- | --- |
| Move | WASD or arrows | Tap the street or drag the portrait thumbstick |
| Wave / hands up / dance | Hold Space / E / Q | Hold the matching pose |
| Find yourself | R | Find me |
| Freeze the street | F or Enter | Look now! |
| Send / retake | Enter / Esc | Send clue / Retake |
| Menu at the gate / pause in the street | Esc | Game Menu / Pause |

Tap **?** at the gate for **No timer** or **Reduced motion**. Turn on **Toggle poses** for one-finger play. Tap the eye on a photo or [pause on the street](docs/paused.jpg) for a scene description. Type your own clue or edit a suggestion.

<details>
<summary><strong>Play with your camera or voice</strong></summary>

- **Use camera** loads MediaPipe Pose Landmarker Lite on your device after consent. Keep both shoulders visible. Raise one hand to wave or both for hands up. To dance, alternate hands or sway your shoulders for three beats. You have 1.25 seconds after the last beat to snap the photo. **Hide** hides the preview. **Camera off** stops capture.
- **Talk** appears after **Look now!** in supported browsers. Tap to start and stop or hold and release. Check the transcript before sending. Indian English is the default. Choose **Spoken Hindi** in settings. With sound on, an installed English voice can read Ravi’s reply.
- The game API receives no webcam footage, pose coordinates or microphone audio. Browser speech recognition may send audio to its own service. [MediaPipe’s notice](public/licenses/MediaPipe-NOTICE.txt) covers usage metrics. Live vision sends your clue and illustrated scene to the configured provider, so leave personal details out. The game server doesn’t store images or clues.

</details>

## Run locally

Use **Node.js 24** and npm. No API key is required for local play.

```sh
git clone https://github.com/zaikaman/bhaiya-idhar.git
cd bhaiya-idhar
npm ci
npm run dev
```

Open [Hostel Gate 3](http://127.0.0.1:3000). The dev command starts Vite and Express together.

For **live vision**, copy [`.env.example`](.env.example) to `.env` if needed. Set `AI_BASE_URL` to your provider’s Chat Completions base URL, `AI_MODEL` to a vision-capable model and `AI_API_KEY` to its server-side key. Restart and check [`/api/status`](http://127.0.0.1:3000/api/status). Keep secrets out of `VITE_` variables.

<details>
<summary><strong>Test and deploy</strong></summary>

Stop the dev server before starting the production build on the same port.

```sh
npm test
npm run build
npm start
```

With the production server running and Chrome installed, run `npm run test:browser` in another terminal. Set `GAME_URL` for a different local port. The [tests](tests) use local play and intercepted API responses. They cover keyboard and touch campaigns, camera and voice simulations, failed requests, daily saves, reverse play and endless runs.

The [Vercel configuration](vercel.json) builds the client, copies the MediaPipe runtime and routes requests to [Express](api/index.ts). For a Node host, build with `npm ci --include=dev && npm run build` and serve with `npm start`. Set `PORT` if needed. The API needs a server runtime alongside `dist`.

Use HTTPS for camera and microphone access. Preserve the Host header, allow 1 MB requests and use an upstream timeout above 26 seconds. [Both endpoints](server/calls.ts) share limits of four concurrent calls, 24 requests per client per minute and 500 provider calls per process by default. Set `CALL_LIMIT` to change the last limit. Counters reset on restart and are independent across instances.

</details>

## Art and sound

OpenAI image generation supplied the cover, gate backdrop, Daily 10 and Midnight Madness panels, and [character portraits](docs/illustrations.md). The [articulated students](src/ink.ts), [street props](src/street.ts) and effects are drawn in code. [Web Audio](src/sound.ts) plays the music and cues. The game uses Lucide, Bangers, Comic Neue, Khand, Kalam, IBM Plex Mono and [MediaPipe Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task). See [licenses and notices](public/licenses).
