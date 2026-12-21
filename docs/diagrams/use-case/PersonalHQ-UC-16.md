# UC-16 Animated homepage

**Status** — Implemented on `/`

**Primary actor** — A visitor opening the portfolio at `/`.

**Goal** — Make the homepage feel like a team of AI agents is assembling it live. Visitors can watch the sequence or start using the portfolio immediately.

## Visual direction

Use the multi-agent portfolio reference for the choreography. Keep Hasitha’s navy background, blue and violet waves, portrait and typography. Give each simulated agent a small colored pointer and a short label. Use cyan, violet, mint and amber for contrast. Let only a few agents lead each beat so the visitor can follow the work.

The agents move continuously between jobs. A pointer reaches a target before the target changes. Selection frames grow from the drag origin, text appears at the caret and the portrait follows its handle. Give supporting pointers short movements near the edges. Keep labels clear of the face, name and buttons.

## Main success scenario

1. The visitor opens the homepage. The existing loader waits for the page, fonts and its two-second minimum.
2. As the loader clears, agents enter from the edges of the hero. A compact bottom bar shows active agents, completed layers and **Skip intro**.
3. The agents assemble the hero in overlapping steps. The visitor can use any visible link immediately.
4. The pointers converge into one final pointer. The editing frames, counter and simulated pointer fade away together.
5. The visitor sees the complete, interactive portfolio. Refreshing at the top of the homepage replays the intro, even after skipping it.

## Timing

Times start when the loader clears. The sequence lasts 4.8 seconds on desktop and 2.5 seconds on phones.

| Time | Visible action |
| --- | --- |
| 0–0.6 s | Pointers fan out. One drags a selection frame across the hero while others mark the text and portrait positions. |
| 0.4–1.5 s | A large PORTFOLIO wordmark briefly flickers behind the composition. The background waves settle into place. |
| 1.1–2.5 s | Text agents reveal the greeting, name and roles. Another agent places the introduction beneath them. |
| 1.7–3.4 s | An agent drags the portrait into its frame. A second agent resizes it from a corner until it aligns with the hero. |
| 2.8–4.0 s | Agents place the configured buttons and social icons. The layer count advances as each group lands. |
| 4.0–4.8 s | Pointers merge in open space, the temporary wordmark and editing controls clear, and the hero settles. |

## Implementation plan

1. **Coordinate startup.** The portfolio mounts `HeroIntro` as the child of `PageLoader`. The loader renders its child when its existing readiness check completes. Start once per mount and clean up on navigation.
2. **Mark the real targets.** In `components/Portfolio/index.tsx`, add stable references for the hero, greeting, roles, copy, portrait, waves, actions and shortcuts. Measure rendered bounds relative to the hero. Respect [UC-14.1](PersonalHQ-UC-14.1.md) visibility and skip empty groups. If links resolve late, show them in their final positions.
3. **Build the animation.** Add a scoped `HeroIntro` component and timeline under `components/Portfolio/`. Use the Web Animations API for transforms and opacity. Reserve the final layout from the first frame. Clip decorative elements to the hero, mark them aria-hidden and set pointer-events to none. Keep the skip button independently focusable. Derive the counters from scheduled agents and actual completed groups.
4. **Handle interruptions.** Use one finish routine for completion, Skip intro, Escape, keyboard focus entering the portfolio, user interaction, scrolling away, resize and animation errors. Cancel animations, remove temporary styles and release listeners. Preserve the visitor’s original click, scroll position, focus and system cursor.
5. **Adapt and verify.** Start with up to 20 pointers on wide screens, 8 on tablets and 4 on phones. On phones shorten the sequence to about 2.5 seconds, target visible elements only and position controls above the safe area. Preserve the full-height hero and allow taller content to scroll.

## Alternate paths

- For reduced motion, a deep link below the hero or a restored scroll position below the top, show the finished portfolio immediately after loading.
- If JavaScript, animation support or measurement fails, leave the server-rendered content visible.
- If the portrait fails to load, omit its animation and finish the other groups. Keep the navigation and CV download accessible throughout.

## Acceptance checks

- Record first visits at 1440 × 900, 759 × 632 and 390 × 844. Verify alignment, readable labels, natural pointer movement and absence of horizontal overflow.
- Compare the final frame with the static homepage at each size. Confirm the hero fills at least 100svh and the About section follows naturally.
- Test slow loading, disabled hero links, empty shortcut rows, orientation changes, direct entry at `/#projects`, refresh and browser back navigation.
- Skip during each beat and activate a real link mid-animation. Confirm the action works on the first attempt and all temporary elements disappear.
- Check reduced motion, keyboard navigation and screen-reader output. Verify that the full heading is announced once and animation counters stay silent.
- Run TypeScript, ESLint and a production build. Check the browser performance trace for repeated layout reads and dropped frames during the busiest beat.
