# UC-01 Schedule a task

**PersonalHQ** — Next.js personal website / Fully dressed use case

The owner can schedule a task directly in PersonalHQ, even when the owner’s custom LMS and TECMIS API services are offline.

| Field | Description |
| --- | --- |
| Scope and level | PersonalHQ task calendar. User goal. |
| Primary actor | The website owner, Hasitha Sandakelum. |
| Owner’s interests | Save each task once, keep it private and find it again after reloading. |
| Trigger | The owner selects a date in **To-do** and chooses **Add task**. |

## Preconditions

1. The owner is signed in and has opened the To-do calendar.
2. **The Next.js server has successfully connected to the database** and has permission to write task records.

## Main success scenario

1. PersonalHQ opens the task form with the selected date filled in.
2. The owner enters a title, selects a category and optionally adds times and notes.
3. The owner chooses **Add task**. The server verifies ownership and validates the details.
4. The server saves one pending task for the owner and confirms the database write.
5. PersonalHQ displays the task in the day panel and **List**, then updates the pending count on **Home**.

## Extensions and exceptions

### 2a. No date

If the owner clears the date and times, save the task under **Unscheduled** in **List** and omit it from the calendar.

### 3a. Invalid input

Keep the form open for correction. Require a title for every task and a date for timed tasks. An end time requires an earlier start time.

### 4a. Database error

If the connection drops, keep the draft and offer **Retry**. Check whether the first write succeeded before retrying to prevent duplicates.

## Guarantees

- **Success** — One pending task persists after reload. All affected views agree.
- **Minimum** — Cancellation or a rejected write leaves existing tasks and counts unchanged. Never report success for an unconfirmed write.

## Requirements and acceptance check

Use the owner’s local time and the Study, Work, Personal and Health categories.

- [ ] With both academic APIs offline, save “Submit lab report” for 14:00 to 15:00.
- [ ] Reload and verify one entry.
- [ ] Reject an end time of 13:00 for the same start time without adding a second entry.
