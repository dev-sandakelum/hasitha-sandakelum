# UC-18.1 Flame mascot for the To-do assistant

**Parent** — [UC-18 AI-assisted to-do management](PersonalHQ-UC-18.md)

**Status** — All six reactions are available at `/mascot`. Select a state again to replay it. Simulate voice generates a changing level capped by the slider.

**Goal** — Let the owner see when the assistant is listening, processing a request, responding, or reporting the outcome of a task change.

## Owner flow

1. Opening the assistant shows the idle flame. Starting microphone capture switches her to listening.
2. Submitting an image or message starts thinking. The first streamed response content starts speaking. When speech playback is active, follow playback through its last audio frame.
3. Return to idle while a proposed task change awaits review. Play success only after the server confirms a save. On failure, show the error expression alongside the actionable message from UC-18.
4. A new event interrupts the current expression immediately. Ignore late events from cancelled requests. Keep text status available independently of the artwork.

## Integration notes

Import `Mascot` from `components/Mascot` in a client component. Set the state to thinking when the request starts, speaking when the first content arrives, and idle when streaming and playback finish. For text alone, vary the level briefly as chunks arrive and decay it between chunks. The demo shows how to drive a changing level. Use `onSuccessEnd` to reset the parent state and increment `replay` for consecutive successes.

On a microphone button click, request audio with `navigator.mediaDevices.getUserMedia({audio:true})`. Connect an AudioContext media stream source to an AnalyserNode. Each animation frame, call `getFloatTimeDomainData`, take the square root of the mean squared samples, multiply by a gain such as 4 and clamp to 0–1. Pass a stable `useMotionValue(0)` as volume and call its `.set()` with each level. For spoken replies, sample the playback source instead. Cancel the frame, disconnect nodes, stop capture tracks and close the audio context on stop or unmount.

## Delivery stages

1. **Static likeness** — Compare the original “Glowing Flame AI Headphones Mascot.png” and the inline SVG at equal scale. Check the curled silhouette, warm core, expression, headphone perspective, glowing AI lettering, butterfly and sparks. Keep the back flame, tip, body, pupils, lids, brows, mouth, headphones, lettering, wings and sparks independently addressable. Stop for approval.
2. **Idle** — Add Framer Motion to the approved React and TypeScript artwork. Verify breathing, blinking and secondary motion before extending it.
3. **Agent reactions** — Add the remaining states, six demo buttons and a volume slider. Include a short integration note covering stream events, microphone and voice playback levels, and cleanup.

## Component contract

```tsx
<Mascot state="idle" volume={0} size={240} />
```

Size is the square width in pixels. Clamp volume to 0–1. Use microphone amplitude while listening and voice amplitude while speaking. A text stream without audio uses a gentle speaking cycle.

| State | Visual response |
| --- | --- |
| idle | Warm amber, slow 2–3% squash and stretch, soft flicker, blink every 3–5 seconds, occasional gaze drift, lazy sparks and rare wing flutter. |
| listening | Lean forward, taller calmer flame, wider eyes, raised brows, brighter AI and earcups pulsing with volume. |
| thinking | Bob sideways, swirl the tip, look up and circle the pupils. Furrow the brows, form a small O, orbit the embers and flutter faster. Deepen the gold and brighten the core. |
| speaking | Squash for 100–150 ms, then bounce with volume. Move between closed, small O, open and smiling mouth shapes. Use golden yellow and emit extra sparks on loud peaks. |
| success | Hop once with happy arc eyes, wider smile, deeper blush and an ember burst. Settle to idle without repeating while the prop stays unchanged. |
| error | Shrink and dim to terracotta. Tilt the head, offset the brows, double blink and use a wavy mouth. Flicker the AI lettering and let sparks fall and fade. |

## Acceptance checks

- Blend from the current pose over 150–250 ms and colors over about 300 ms. Tip, wings and sparks trail the body. Interrupting a hop or speaking transition must not snap or reset a newer state.
- Limit head and pupil tracking to 4–6 px, disabled while thinking. Use motion values for pointer and audio samples, favor transforms and opacity, and target 60 fps without React rendering every frame.
- Reduced motion keeps expression and color cues while removing bounce, orbiting and pointer tracking. Release timers, listeners, audio resources and frame callbacks when no longer needed.
- The demo works without microphone permission. Live capture starts only on owner action. The mascot never changes tasks itself.
