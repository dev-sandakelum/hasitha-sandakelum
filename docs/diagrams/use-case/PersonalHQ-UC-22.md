# UC-22 · Admin error handling and recovery

**Status** — Implemented in Admin

**Actor** — The PersonalHQ owner, including during sign-in

**Goal** — Understand what failed, know whether work was saved, and take the safest next action without losing the current task.

## Scope

Cover the sign-in screen and every Admin tab, nested editor, dialog and assistant. Include requests to shared endpoints such as `/admin/sources`, uploads and the BD4 endpoints under `/api`. Leave public pages unchanged.

## Main flow

1. An operation fails. Stop its loading indicator and release any disabled controls. Keep the current tab, selection, draft and last successful data whenever the view can remain mounted.
2. Identify the affected area and operation. Map the failure to a stable PersonalHQ code. Retain the actual HTTP status separately when a response exists.
3. Open one error dialog above the active editor or modal. State what failed, what happened to the owner's work and what they can do next. Only claim that a change was saved or rejected when the outcome is known.
4. The owner can copy diagnostic details, dismiss the dialog or choose the suggested recovery action. Dismissal never submits, discards or retries work.
5. On successful recovery, update the affected view, clear the error and restore focus. If recovery fails, update the same dialog without stacking another one.

## Popup design

Example for a stale project edit in UC-21

```text
╭─────────────────────────────────────────────────╮
│  ◇   Projects · Save                         ×  │
│                                                 │
│  This project changed elsewhere                 │
│  Your edits are still here. Compare them with   │
│  the latest version before saving again.        │
│                                                 │
│  ADM-DATA-001   ·   HTTP 409         [Copy]     │
│                                                 │
│                 [Keep editing] [Review latest]  │
╰─────────────────────────────────────────────────╯
```

- Match the white Admin theme. Use a centered white panel up to 440 px wide, a fine gray border, 16 px corners, soft shadow and dim backdrop. Allow 16 px side margins on phones and scroll inside the panel on short screens.
- Pair a small Lucide icon with the area and action. Use amber for recoverable conflicts and red for failures. Use a dark 20 px heading, readable 14 px explanation and a selectable monospace code. Keep the primary action dark and the secondary action outlined. Hide unavailable actions.
- Use a native modal dialog with an accessible title and description. Focus the safest action, keep keyboard focus inside and return it to the initiating control on close. Escape, Close and a backdrop click dismiss only the error. Keep the underlying editor open. Never auto-dismiss.
- Fade and scale in over 160 ms. Respect reduced motion. Keep buttons reachable at 200% zoom. Announce copy success or failure and leave the code selectable if clipboard access fails.

## Error codes and recovery

Codes are stable across tabs. Use the operation and module to distinguish incidents. Prefer a recognized server code over a generic HTTP mapping. Never infer a database outage or offline connection from an unspecified failure.

| Code | Evidence | Recovery |
| --- | --- | --- |
| ADM-NET-001 | Device reports offline during a failed request | Keep work open and retry once online |
| ADM-NET-002 | Request timed out or HTTP 408 | Retry reads. Check the result of writes first |
| ADM-NET-003 | Request failed without a response and cause is unknown | Check connectivity and offer a safe retry |
| ADM-AUTH-001 | HTTP 401 | Sign in again, or correct credentials on the sign-in screen |
| ADM-AUTH-002 | HTTP 403 | Explain access is denied and return to the previous view |
| ADM-DATA-001 | HTTP 409 or 412, stale version | Fetch the latest version separately and preserve local edits |
| ADM-DATA-002 | HTTP 404, missing record | Refresh the affected list |
| ADM-DATA-003 | HTTP 400 or 422, rejected input | Return to the affected field with its validation message |
| ADM-FILE-001 | HTTP 413 or confirmed file size limit | Show the actual limit for this upload and choose another file |
| ADM-FILE-002 | HTTP 415 or confirmed unsupported format | Show the allowed formats and choose another file |
| ADM-RATE-001 | HTTP 429 | Respect Retry-After when supplied and prevent premature retries |
| ADM-SVC-001 | HTTP 5xx or confirmed dependency failure | Keep last good data and retry when safe |
| ADM-API-001 | Unexpected response format or unclassified HTTP error | Show the actual status if available and offer recovery |
| ADM-UI-001 | Rendering failure | Show a fallback with the same code and a reset action |
| ADM-UI-002 | Uncaught client exception or rejected promise | Preserve the working view if possible and offer dismissal |
| ADM-UNK-001 | Unclassified failure | Show a safe message and copyable reference |

## Capture and safeguards

- Mount a shared client error provider in `app/admin/layout.tsx`. Report handled failures from existing catch blocks, request helpers, upload handlers and event callbacks. Check unsuccessful HTTP responses, malformed payloads and explicit errors inside successful responses. Avoid replacing global fetch.
- Add an Admin route error boundary and a minimal independent fallback if the popup cannot render. Listen for uncaught errors and unhandled promise rejections only while Admin is mounted. Remove listeners on unmount. Server failures must reach the client as safe error responses or boundary failures. A browser crash or failure before the app loads cannot open an in-app dialog.
- Keep ordinary field validation inline. Ignore intentional cancellations and superseded requests. Report a recurring background failure once per area, operation and code until recovery. Keep a stale-data indicator visible after dismissal. Queue distinct failures and give user actions priority over background refreshes.
- Never replay a destructive operation automatically. If a save, upload or deletion loses its response, say “We couldn't confirm the change.” Check the latest state before allowing a repeat. Warn before a reload that could discard unsaved work.
- Copy only the code, area, operation, timestamp, optional HTTP status and safe request reference. Exclude raw exception text, stack traces, credentials, headers, URLs with query strings, form contents and private notices. No external reporting service is required.

## Acceptance checks

1. Simulate an offline Feedback request, a 401 in Settings and a 503 in Techmis. Each shows the correct code and a different recovery action. Repeated polling produces no duplicate dialogs.
2. Trigger a Projects conflict. Review the latest copy without overwriting the draft. Dismissing the popup returns focus to the editor.
3. Reject an oversized image and an unsupported CV file. Verify the applicable size and format guidance.
4. Interrupt a BD4 save or a feedback deletion after sending the request. Verify that recovery checks the saved state and never repeats the write automatically.
5. Trigger a render exception, an unhandled rejection and an invalid JSON response independently. Verify the fallback or popup and check that copied details contain no private data.
6. Test keyboard navigation, reduced motion, mobile layout and a popup over an existing modal. Verify that intentional navigation causes no error popup and that public pages remain unchanged.
