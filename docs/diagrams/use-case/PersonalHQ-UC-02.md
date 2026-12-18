# UC-02 Review and update the task calendar

**PersonalHQ** — Next.js personal website / Fully dressed use case

Find an existing task, reschedule it or change its status. The calendar works even when the owner’s custom LMS and TECMIS APIs are offline.

- **Scope and level** — PersonalHQ task calendar. User goal.
- **Primary actor** — The website owner, Hasitha Sandakelum.
- **Owner’s interests** — Keep one accurate task record across the calendar, List and Home.
- **Trigger** — The owner opens To-do to review a day or change an existing task.

## Preconditions

1. The owner is signed in. At least one saved task exists for the update scenario.
2. The Next.js server has successfully connected to the database and can read, update and delete the owner’s tasks.

## Main success scenario

1. The owner opens Month or Week and uses the arrows or Today to find a date.
2. PersonalHQ shows tasks for the visible categories. The owner selects a date and opens a task in the day panel.
3. The owner chooses Edit, changes the date or time and selects Save.
4. The server verifies ownership, applies the UC-01 validation rules and updates the existing task by ID. After confirmation, the calendar and List show the new schedule.
5. When the work is done, the owner selects Mark complete. The server saves the new status. PersonalHQ updates all views and reduces the Home pending count by one.

## Extensions and exceptions

- **1a. Unknown date** — Search titles and notes. Open a dated result on its day or an undated task in List.
- **2a. No visible tasks** — Show the empty day and active filters. Let the owner restore hidden categories or expand additional tasks for that day.
- **2b. Review only** — The owner closes the panel. No task or count changes.
- **3a. Clear schedule** — Clear the date and both times. Keep the task under Unscheduled in List.
- **3b. Delete** — Ask for confirmation. Delete only the selected task and refresh counts. Cancelling leaves it unchanged.
- **4a. Invalid edit** — Explain the invalid field and keep the draft open for correction.
- **4b. Save interrupted** — If a database write fails or times out, preserve the draft and verify the stored state before retrying. Apply this rule to every change.
- **5a. Reopen** — Restore pending status without changing the schedule, category or notes.

## Guarantees

- **Success** — The saved change survives a reload. Each view and count reflects the same record.
- **Minimum** — Cancellation or rejection leaves the stored task intact. If a write is unconfirmed, retain the draft and check the saved state before retrying.

## Implementation and acceptance checks

Reuse the Task, Schedule, Category and TaskStatus definitions from UC-01. A calendar entry is a view of the existing task. Moving it keeps the same task ID.

## Suggested implementation order

1. Build Month, Week and List from the owner’s saved tasks. Start weeks on Monday and use the owner’s time zone. On phones, show the day panel below the calendar.
2. Add title and notes search, category filters and a way to show all tasks on busy days. Keep undated tasks accessible in List.
3. Extend TaskService to edit, complete, reopen and delete tasks. Derive the owner ID from the signed-in session and check it on every read and write.
4. Extend TaskRepository to update or delete by both task ID and owner ID. Set the requested status explicitly so a repeated completion cannot reopen a task.
5. After a confirmed change, refresh the old and new dates, List and Home. Count pending tasks across the workspace, regardless of calendar filters.

## Validation and recovery

- **Task details** — Require a title and category. A time needs a date. An end time requires an earlier start time on the same day.
- **Access lost** — If the session expires, require sign-in. If the task no longer exists or belongs to another owner, block the change and refresh the list.
- **Database unavailable** — Show a retry option. If the save response was lost, fetch the task before retrying. Never report success until the stored result is known.

## Acceptance checks

- [ ] **T1** With both academic APIs offline, move “Submit lab report” from 31 December to 1 January. Reload. Verify the same ID appears once in January and no longer in December.
- [ ] **T2** Complete the task twice. The pending count falls once. Reopen it and verify the count returns to its starting value without changing the schedule.
- [ ] **T3** Hide Study, then restore it. Search a word from the notes. Verify the same task opens and no record was deleted.
- [ ] **T4** Set a 14:00 start and a 13:00 end. Verify the edit is rejected. Clear both times and the date, save and find the task under Unscheduled.
- [ ] **T5** Cancel a deletion and verify the task remains. Confirm deletion and verify only that task disappears. Deleting a completed task leaves the pending count unchanged.
- [ ] **T6** Interrupt a save, reconnect and retry. Verify that the final state matches the intended change and that no duplicate task appears.
- [ ] **T7** On a phone, select a day with several tasks. Check that all tasks are reachable below the calendar and that cancelling an edit preserves the saved details.
- [ ] **T8** Try to update a task outside the signed-in owner’s account. Verify that the server returns no task details and changes no records.
