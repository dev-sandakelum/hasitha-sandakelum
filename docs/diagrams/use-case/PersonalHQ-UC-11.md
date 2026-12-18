# UC-11 Manage feedback forms

**Primary actor** — The signed-in PersonalHQ owner.

**Goal** — Share a feedback form, control when it accepts submissions and review the answers people have sent.

**Preconditions** — The feedback SQLite database is writable. The portfolio form and birthday survey have stable public IDs.

## Main success scenario

1. Open **Feedback** in the admin sidebar. Sign in through Settings if the owner session has expired.
2. View each form's title, public link, availability and response count. Existing forms start open.
3. Open a form's responses. Read the newest submissions first, with their submission time, rating and answers. Load older responses in batches.
4. Close the form to stop collecting feedback. Its public link displays a closed message. A visitor who opened the form earlier also receives a closed message if they try to submit.
5. Reopen the form to resume collection at the same link. All previous responses remain available.

## Exceptions and acceptance checks

- Private reads and changes require the owner session. Public visitors can only check availability and submit to open forms.
- Show an empty state when a form has no replies. Treat missing optional survey answers as unanswered.
- An unsuccessful database operation shows an error and permits retry.
- Changing one form's availability has no effect on another form. Closing and reopening persist across reloads.
- Existing portfolio comments and structured birthday survey responses remain readable without migrating or deleting stored answers.
