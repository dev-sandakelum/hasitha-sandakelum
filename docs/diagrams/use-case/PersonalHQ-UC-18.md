# UC-18 AI-assisted to-do management

**Status** — Implemented in the signed-in Admin workspace.

## Configuration

Set the private `GROQ_API_KEY` in `.env.local` and in the deployment environment. Restart Next.js after local changes. Groq's `openai/gpt-oss-120b` plans tasks from the request, current tasks and recent chat. For images, Groq's `qwen/qwen3.8-27b` first transcribes the upload. The app keeps no uploaded image in storage.

Without local credentials, basic commands include “Show tasks”, “Add report tomorrow”, “Find report”, “Move report to 2027-02-05”, “Rename report to Draft report”, “Complete report”, “Reopen report” and “Delete report”. Use Edit on a suggestion to refine the schedule, category or notes before saving.

**Actor** — Hasitha, signed in to PersonalHQ.

**Goal** — Manage to-dos through the [flame mascot](PersonalHQ-UC-18.1.md) from any Admin tab without leaving the current page.

## Chatbot placement and scope

- Keep the last 32 messages available to the planner while the admin page stays open, including image transcripts, draft details and displayed task IDs. Refreshing clears the conversation. Short replies continue the current task. Manual approval is the default on each page load.

- After sign-in, the mascot stays fixed in the bottom-right corner of the Admin workspace as the page scrolls. Hide her on public pages and the sign-in screen.
- Clicking or tapping the mascot opens a chat panel above her. Its opening message is “I can help with your to-dos. Tell me what to do or upload an image.”
- Keep the chat and pending suggestions available when the owner minimizes the panel or switches Admin tabs. Clear them on sign-out. Keep the panel within the viewport on phones.
- For this release, the assistant can only help with to-dos. Opening chat in another tab gives her no access to that tab’s content or controls. For unrelated requests, briefly explain the current scope and offer to create a task instead.
- Use the mascot’s idle, thinking, speaking, success and error reactions to reflect the conversation. Reserve listening for active microphone capture.

## Main scenario

1. The owner opens the mascot chat from any Admin tab and uploads an image or writes a request.
2. The server sends the image and request to the configured AI provider. The assistant identifies actionable items and proposes task titles, notes, categories, dates, and times when the source provides them.
3. The owner reviews the proposal and can edit or remove each task before adding it.
4. The owner can ask the assistant to find, reschedule, edit, complete, reopen, or delete existing tasks. The assistant shows the exact proposed changes and applies them after the owner confirms.
5. The updated list appears in To-do and remains available after reloading.

## Approval controls

The hand requires review for every change. The shield automatically saves one text-based addition and requests review for images, batches, edits and deletions. The bolt requires explicit opt-in and applies all to-do changes, including deletions. Refresh resets the choice. A failed batch stops and leaves unsaved changes available for review.

## Rules and exceptions

- Reuse the existing task model and validation. Leave unknown dates unscheduled and ask for clarification when a requested change is ambiguous.
- The assistant can read and change only the signed-in owner's tasks. Enforce this on the server for every AI request and task operation.
- Keep provider credentials on the server. Validate image format and size before processing, and do not retain uploads unless the owner explicitly saves them.
- Distinguish proposed changes from saved changes. Require deletion confirmation unless full access is enabled.
- If image analysis, the provider, or task storage fails, show a useful error and preserve the current tasks and any unsaved proposal.
- Show progress during analysis and prevent duplicate submissions.

## Acceptance criteria (manual mode)

1. A screenshot containing two clear action items yields two editable task suggestions without inventing missing dates.
2. An approved proposal creates tasks in the existing To-do list.
3. A request to reschedule or complete a task previews the target and change, then updates the right task after confirmation.
4. An unclear request or failed provider call makes no task changes.
5. A signed-out request cannot access images, task data, or AI operations.
6. From Blogs, the owner can create a to-do without leaving the editor or losing unsaved work. The saved task appears in To-do.
7. “Publish this blog” makes no changes. The assistant can offer to add “Publish blog” to the to-do list and waits for confirmation.
