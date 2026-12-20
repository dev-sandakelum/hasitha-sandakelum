# UC-11 Manage feedback forms

**Primary actor** — The signed-in PersonalHQ owner.

**Goal** — Share a feedback form, control when it accepts submissions and review the answers people have sent.

**Preconditions** — The feedback tables in Supabase are available. The portfolio form and birthday survey have stable public IDs.

## Public feedback forms

Both public forms use the shared components in `components/Feedback`. The profile links to the portfolio. The introduction sits beside the questions on desktop and above them on smaller screens.

- Use `FeedbackLayout`, `Panel` and `Question` to group the form and its instructions.
- Use `Rating` for five reactions or stars, `Choices` for single, multiple or illustrated options, and `TextAnswer` for short answers or comments with a character count.
- Use `Submit` for sending and retry feedback. Preserve answers after a failed submission. Show confirmation when the browser session has already submitted the form.
- Both portfolio questions are required. Only questions 1 and 3 are required for the birthday survey. Keep all options keyboard accessible.

## Main success scenario

1. Open **Feedback** in the admin sidebar. Sign in through Settings if the owner session has expired.
2. View each form's title, public link, availability and response count. Existing forms start open.
3. Open a form's responses. Read the newest submissions first, with their submission time, rating and answers. Load older responses in batches.
4. Close the form to stop collecting feedback. Its public link displays a closed message. A visitor who opened the form earlier also receives a closed message if they try to submit.
5. Reopen the form to resume collection at the same link. All previous responses remain available.

## Exceptions and acceptance checks

- In **View responses**, archive spam or misuse from the Inbox. Restore it from Archived. Show separate counts and paginate each list newest first. Only the owner can move responses. Preserve the original answers, submission time and session limit.

- Private reads and changes require the owner session. Public visitors can only check availability and submit to open forms.
- Show an empty state when a form has no replies. Treat missing optional survey answers as unanswered.
- An unsuccessful database operation shows an error and permits retry.
- Changing one form's availability has no effect on another form. Closing and reopening persist across reloads.
- Existing portfolio comments and structured birthday survey responses remain readable without migrating or deleting stored answers.
