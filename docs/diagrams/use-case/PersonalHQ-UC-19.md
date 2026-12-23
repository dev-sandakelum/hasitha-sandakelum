# UC-19 · Techmis notice board

**Actor** — Signed-in PersonalHQ owner, in Admin → Techmis.

## Flow

1. Reuse UC-10 authentication, configured feed, refresh, stale-data warnings and newest-first receipt groups. Show 25 at a time. The receipt day comes from createdAt. A notice may have been published much earlier.
2. Follow reference 1 (Modern University Notices Dashboard.png). Each white card has a category badge and illustration, clean title, two-line summary, posted date and open arrow. Use two columns when space permits and one on phones.
3. Follow reference 2 (Engineering Technology Exam Results Dashboard.png). Open a labelled modal displaying the full title, posted time, category, section, audience, summary, highlighted action, key points and important dates. Show the original document link and verification note together. Close by Escape, backdrop or close button and return focus to the card.

## Markdown mapping and checks

- Read the level-two heading or fall back to the feed title without the TECMIS prefix. Split bold Posted, Category, Section and For labels into fields. Keep quoted Action required separate. Collect the two level-three lists independently. Preserve other Markdown in the body, omit missing sections and treat subscript attribution as text. Allow HTTP(S) links only and suppress embedded HTML and images.
- The Engineering Technology example belongs to November 14 but shows October 12 at 17:24, three key points and two dates. The ICT example shows November 11, the timetable action and exam dates from November 16 to December 17.
- Verify plain notices, absent fields, unsafe links, long titles, keyboard navigation and narrow screens. Never modify the original feed or mark a notice done by opening it.

## ICT inbox and archive

The Techmis tab opens on ICT · 9th batch. Classify notices by the For line and heading, including BICT and the full degree name. Exclude notices addressed only to women. Prefer explicit TG intake or batch numbers, then use study level. Use TG/2024 for intake. For level-only notices use the current date in Sri Lanka, regardless of publication date. Level 2 runs through June 30, 2027. Level 3 starts July 1, 2027 and Level 4 starts July 1, 2028. Reclassify open tabs at the cutoff. Include ICT-wide notices without a cohort restriction. Route other departments, unrelated cohorts and unclassified notices to Archived.

Recompute both folders from the current feed before pagination on each refresh. Keep date groups, detail dialogs and counts in both views. Archiving is a display filter only and never changes the upstream record.

## Read status and arrivals

Seed existing cached notices from their current seen flags. New IDs start unread regardless of upstream flags. Preserve each cached ID's local status across refreshes in the encrypted source store. Opening a notice marks it read. Use Mark unread in the dialog to revisit it later. This never changes the upstream feed or done flag.

While Admin is visible, check the enabled feed every minute and catch up when returning to the tab. A blue dot marks unread cards. Show separate unread totals for the two folders and only the matching inbox count in the sidebar. Suppress zero badges.
