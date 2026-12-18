# UC-01 Schedule a task

**PersonalHQ, Next.js personal website**

The owner is signed in. The Next.js server has successfully connected to the database and can write tasks. Scheduling works independently of the owner's LMS and TECMIS API services.

```mermaid
classDiagram
    direction TB
    class TaskDraft {
        <<input>>
        +UUID requestId
        +String title
        +Category category
        +Date date [0..1]
        +Time start [0..1]
        +Time end [0..1]
        +String notes [0..1]
    }

    class TaskService {
        <<service>>
        +schedule(TaskDraft draft) Task
        -requireOwner() Owner
        -validate(TaskDraft draft) void
    }

    class TaskRepository {
        <<persistence>>
        +saveOnce(Task task) Task
        +list(UUID ownerId) Task[]
        +countOpen(UUID ownerId) Int
    }

    class Owner {
        <<entity>>
        -UUID id
        -String timeZone
    }

    class Task {
        <<entity>>
        -UUID id
        -UUID requestId
        -String title
        -Category category
        -TaskStatus status = PENDING
        -String notes [0..1]
        +isScheduled() Boolean
    }

    class Schedule {
        <<valueObject>>
        -Date date
        -Time start [0..1]
        -Time end [0..1]
        +isValid() Boolean
    }

    class Category {
        <<enumeration>>
        STUDY
        WORK
        PERSONAL
        HEALTH
    }

    class TaskStatus {
        <<enumeration>>
        PENDING
        COMPLETED
    }

    TaskService ..> TaskDraft : validates
    TaskService ..> TaskRepository : uses
    TaskService ..> Task : creates
    Owner "1" -- "0..*" Task : owns
    Task "1" *-- "0..1" Schedule : contains
    Task ..> Category : category
    Task ..> TaskStatus : status
```

## Design decisions

- **Ownership.** The server identifies the owner from the authenticated session. A draft cannot choose its owner. The database stores the ownership relationship as `ownerId` on each task.
- **Optional schedule.** A task without a date has no schedule and appears under Unscheduled in List. A dated task can omit both times. Interpret times in the owner's time zone.
- **Validation.** Require a nonblank title and a category. A time requires a date. An end time requires an earlier start time on that date.
- **Safe retries.** Generate a request ID for each new submission. Enforce a unique database constraint on `(ownerId, requestId)`. If the write result is uncertain, retain the draft and retry with the same ID. Return the existing task if the write already succeeded.
- **Confirmed save.** Start a new task as pending. After the write succeeds, refresh List and the Home pending count. Refresh the day panel for a dated task.

## Acceptance checks

- [ ] With both academic APIs offline, save “Submit lab report” from 14:00 to 15:00. Reload and verify one task in the calendar and List.
- [ ] Attempt to save a 14:00 start and a 13:00 end. Verify that validation keeps the form open and saves nothing.
- [ ] Save a task with no date or time. Verify that it appears in List and has no calendar entry.
- [ ] Simulate a lost response after a successful write. Retry and verify that the pending count increased only once.
