# UC-15 Create and edit feedback forms

**Primary actor** — The signed-in PersonalHQ owner.

**Goal** — Build, preview and publish feedback forms from **Admin → Feedback** using the same workspace as the [UC-13 blog editor](PersonalHQ-UC-13.md). Visitors answer the published form at `/feedback?id=<form-id>`. The owner manages availability and reviews responses through [UC-11](PersonalHQ-UC-11.md).

**Preconditions** — The owner has an authorized session. Supabase can store form definitions, published versions and responses.

## Main success scenario

1. Open **Admin → Feedback**. Select **New form** to start in **Details**, or **Edit** on an existing form to open **Editor**.
2. Enter a title, introduction and optional completion time. PersonalHQ assigns a stable form ID when the draft is first saved.
3. Switch to **Editor**. Insert sections and questions from the vertical toolbar. Configure the answers, mark required questions and drag blocks into order.
4. Select **Preview** and try the form, including conditional questions and validation. Return to **Editor** to adjust the draft.
5. Select **Save draft** to resume later or **Publish** to make the form public. The server checks owner access, validates the definition and saves a published version.
6. Copy the public link after publication succeeds. A visitor opens the link and submits a response. The owner selects **View responses** to read the answers under the questions the visitor saw.

## Editor workspace

Reuse the blog editor’s compact top bar and vertical toolbar between the admin navigation and content. Keep the header height, action positions and workspace width consistent across all three views. Show one view at a time. Preserve current edits, block order and editing mode when switching views. Warn before discarding unsaved changes.

| View | Owner controls |
| --- | --- |
| **Details** | Edit the title, introduction and completion time. Show the linked profile and derive required-question guidance from the current question order. |
| **Editor** | Insert blocks, edit them inline, duplicate, remove or reorder them within and across sections. Offer drag handles, touch controls and keyboard movement. Show insertion tools only in this view. |
| **Preview** | Render the current draft with the shared public feedback components at their actual display size. Use local test answers. Simulate submission and confirmation without writing responses or consuming the visitor’s session allowance. |

The top bar provides **All forms**, **Save draft**, **Publish** or **Publish changes**, and **Unpublish** when public. Keep the public link and response management on the forms list.

### Blocks, Split and Markdown

Use the same three editing modes as Blogs. **Blocks** shows the visual editor. **Split** pairs it with editable Markdown. **Markdown** gives the source the full editing area. Synchronize valid edits in both directions. Represent structured questions with fenced `feedback` blocks containing their stable IDs, types, prompts, validation rules and options. Use Markdown for section headings and explanatory text.

If the source is incomplete, preserve the text, identify the affected block and retain the last valid visual version. Prevent publishing until the error is fixed. Switching modes or reopening a saved draft must preserve question identities, option order, images and conditional rules.

### Reusable form elements

Use the shared controls in `components/Feedback` for the editor, preview and public form.

| Block | Configuration |
| --- | --- |
| Section | Heading, optional instructions and ordered questions. Moving a section moves its questions together. |
| Rating | Five reactions or five stars, with labels for each value. |
| Single choice | Editable, reorderable options with one selection at a time. |
| Multiple choice | Editable options with independent selections. A required group needs at least one selection. |
| Illustrated choice | Option labels, uploaded preview images and accessible descriptions. Allow image replacement and removal. |
| Short answer or paragraph | Placeholder, character limit and a live count for paragraphs. |

Each question has a prompt, optional help text and a **Required** switch. Assign stable IDs to questions and options. Duplicating a block creates new IDs. Number visible questions automatically. Tapping a selected answer or rating again clears it.

Allow a follow-up to appear when a visitor selects a specific earlier answer. For example, selecting **Something was off** on the birthday form reveals the correction field. Clearing or changing that selection hides the field and excludes its value from validation and submission. Flag broken conditions if a referenced option is removed or moved after its follow-up.

## Publishing and response history

- **Draft** — Only the owner can access drafts and previews. Saving edits to a live form keeps the current published version available until **Publish changes** succeeds.
- **Publish** — Require a title and at least one answerable question. Validate prompts, distinct options, IDs, limits, image references and conditions on the server. First publication opens the form. Publishing changes preserves its UC-11 open or closed setting.
- **Close or reopen** — Use UC-11 to pause or resume submissions at the same URL. A closed form shows the closed message.
- **Unpublish** — Confirm before withdrawing public access. Retain the draft, ID, availability setting and response history. Republish at the same URL. Missing, unknown and unpublished IDs show the existing not-found page.
- **Responses** — Record the published version with each response. Resolve historical labels and answers against that version. Keep the existing `example` and `birthday-2027` URLs, responses and browser-session limits when making both forms editable.

## Exceptions and acceptance checks

- [ ] Create a draft, reopen it, reorder a section and edit a question in Split view. Verify the blocks, Markdown and preview agree after reload.
- [ ] Try both existing forms in preview on desktop and mobile. Verify required fields, deselection, image choices, character limits and the birthday correction field. Confirm the response count stays the same.
- [ ] Publish, submit once and check the response in UC-11. A second submission from the same browser session is blocked for that form, including after republishing.
- [ ] Rename, move and remove questions, then publish changes. Check that earlier responses retain their original prompts and answers. If a visitor submits an outdated version, explain that the form changed and offer a reload.
- [ ] Close, edit, publish changes, reopen, unpublish and republish. Verify the public state and stable URL at each step.
- [ ] Reject unauthorized editor, upload, preview and publish requests. Validate public answers against the open published version on the server.
- [ ] On upload or save failure, retain edits and offer retry. On a conflicting edit, warn before overwriting a newer draft. Retrying an uncertain publish must avoid duplicate forms or versions.
