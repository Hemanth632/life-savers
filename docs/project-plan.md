# Life Savers project documentation

## Business case and scope

Life Savers demonstrates a shared workspace for organizing blood-donation activity. A directory, visit schedule and request register make sample coordination records easier to find. The prototype covers registration, recipient references, requests, center search, donation history and learning material. It excludes real clinical decisions, inventory management, messaging and live hospital integrations.

The expected benefit is clearer coordination. A pilot with a blood service would need to measure time to locate records and the completeness of entries before claiming an operational benefit.

## Stakeholders and process

| Stakeholder | Interest | Responsibility |
| --- | --- | --- |
| Donor | Find centers and track visits | Provide a fictional profile in the demo and confirm real visits with a service |
| Recipient coordinator | Track requests | Maintain case references and request status |
| Blood service | Safe, accurate donation process | Confirm eligibility and verify products independently |
| Hospital coordinator | Request visibility | Record and close requests after checking with the service |
| Project team | Deliver a usable prototype | Plan, implement, test and document |

The source report discusses the waterfall model. This implementation uses short iterations within a staged plan so that interface feedback can inform later work. The stages are discovery, design, implementation, verification and handover.

## Requirements

| ID | Requirement | Demonstration |
| --- | --- | --- |
| F1 | Register donors with a display name, city and reported group | Donor directory |
| F2 | Register fictional recipient references and link requests | Recipient records |
| F3 | Record a hospital request and update its status | Blood requests |
| F4 | Search centers and schedule visits | Donation centers and appointments |
| F5 | Show completed visits for a donor | Donor history |
| F6 | Provide process information and a learning quiz | Learn & eligibility |
| N1 | Support desktop and narrow screens | Responsive navigation and layouts |
| N2 | Retain demo records between runs | Local SQLite database |
| N3 | Keep clinical decisions with a qualified service | Notices and referral link |

## Plan and effort

The following is an illustrative estimate for a small team, in person-days. It assumes one person-day is eight hours and excludes deployment or clinical integration.

| Work package | Owner | Effort | Weeks |
| --- | --- | ---: | --- |
| Discovery and requirements | Lead | 2 | 1 |
| Interface and data design | Designer / developer | 3 | 1–2 |
| Local application and persistence | Developer | 5 | 2–3 |
| Functional verification | Tester | 3 | 3–4 |
| Documentation and handover | Lead / tester | 2 | 4 |
| **Total** | | **15** | **4 weeks** |

At an assumed blended rate of 8 hours per day, the estimate is 120 hours. Work may overlap across roles. The timeline is a planning example, and actual effort was not tracked.

```mermaid
gantt
    title Illustrative delivery timeline
    dateFormat YYYY-MM-DD
    section Delivery
    Discovery       :a, 2026-01-05, 5d
    Design          :b, 2026-01-08, 7d
    Implementation  :c, 2026-01-14, 10d
    Verification    :d, 2026-01-22, 6d
    Handover        :e, 2026-01-28, 4d
```

## Risks

| Risk | Impact | Response |
| --- | --- | --- |
| Inaccurate sample entries | Misleading coordination | Label records as fictional and validate required fields |
| Users interpret groups as compatibility | Unsafe decisions | Refer verification to a qualified blood service |
| Real personal data entered | Privacy harm | Use fictional references only and keep the demo local |
| Center schedules become outdated | Missed visits | Require confirmation with the actual center |
| Scope expansion | Delivery delay | Defer live integrations and clinical workflows |

Strengths include a simple setup and a shared view. The prototype has limited data and no live integrations. A future opportunity is co-design with blood services. Misinterpretation of the demo as a clinical system is a material threat.

## Architecture

The browser loads static HTML, CSS and JavaScript from the local Python server. The application exposes a small JSON interface and persists records in SQLite. All state is local to the selected database file.

```mermaid
flowchart LR
    U[Workspace user] --> B[Browser interface]
    B -->|JSON requests| H[Python HTTP application]
    H --> D[(SQLite database)]
```

## Use cases

```mermaid
flowchart LR
    D[Donor] --> R[Register donor]
    D --> B[Book visit]
    D --> H[View donation history]
    D --> L[Read donation guidance]
    C[Coordinator] --> P[Register recipient reference]
    C --> Q[Record request]
    C --> S[Update request status]
    C --> F[Find centers]
```

These actors describe intended workflows. The prototype does not enforce separate accounts or roles.

## Data model

```mermaid
erDiagram
    DONORS ||--o{ APPOINTMENTS : has
    CENTERS ||--o{ APPOINTMENTS : hosts
    RECIPIENTS o|--o{ REQUESTS : references
    DONORS {
        int id PK
        string name
        string city
        string blood_group
        string created_at
    }
    CENTERS {
        int id PK
        string name
        string city
        string address
        string hours
    }
    RECIPIENTS {
        int id PK
        string label
        string city
        string hospital
    }
    REQUESTS {
        int id PK
        int recipient_id FK
        string hospital
        string blood_group
        int units
        string status
    }
    APPOINTMENTS {
        int id PK
        int donor_id FK
        int center_id FK
        string day
        string time
        string status
    }
```

## Application classes and responsibilities

```mermaid
classDiagram
    class Handler {
        +do_GET()
        +do_POST()
        +do_PATCH()
    }
    class Workspace {
        +initialize()
        +snapshot()
        +write_record()
    }
    class SQLite {
        +execute()
        +commit()
    }
    Handler --> Workspace
    Workspace --> SQLite
```

Workspace represents the module-level functions in app.py. SQLite connections provide persistence.

## Data flow

Level 0 shows the workspace boundary.

```mermaid
flowchart LR
    U[Workspace user] -->|Forms and searches| S[Life Savers]
    S -->|Records and results| U
    S <-->|Stored records| D[(Local database)]
```

Level 1 separates the main processes.

```mermaid
flowchart LR
    U[Workspace user] --> R[1 Register records]
    U --> A[2 Schedule visits]
    U --> Q[3 Manage requests]
    U --> V[4 Browse and learn]
    R --> D[(Local database)]
    A <--> D
    Q <--> D
    D --> V
    V --> U
```

## Sequence and collaboration

```mermaid
sequenceDiagram
    actor User
    participant UI as Browser
    participant API as Python application
    participant DB as SQLite
    User->>UI: Submit visit form
    UI->>API: POST appointment
    API->>DB: Check donor, center and existing visit
    DB-->>API: Matching records
    API->>DB: Store scheduled visit
    API-->>UI: Return record ID
    UI->>API: Refresh workspace
    API-->>UI: Return current records
```

```mermaid
flowchart LR
    U[User] -->|1. Select visit| UI[Browser]
    UI -->|2. Submit| H[Handler]
    H -->|3. Validate and save| DB[(SQLite)]
    H -->|4. Return result| UI
    UI -->|5. Show result| U
```

## Verification and manual report

Run `python -m unittest discover -s tests -v` for the automated functional suite. It covers initial data, donor registration, booking, duplicate prevention, request lifecycle, input validation and HTTP round trips.

| Case | Steps | Expected | Observed |
| --- | --- | --- | --- |
| M1 | Open overview | Summary and recent records appear | Pass |
| M2 | Register a fictional donor | Donor appears in directory | Pass |
| M3 | Open a recipient’s new request form | Reference and hospital are prefilled | Pass |
| M4 | Search centers for Chennai | Only matching sample centers appear | Pass |
| M5 | Open donor history | Completed visits appear | Covered by workflow tests; manual check pending |
| M6 | Complete learning quiz | Score and referral appear | Manual check pending |

The manual observations were made against the local preview. Automated tests use a temporary database.
