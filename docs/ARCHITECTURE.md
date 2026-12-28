# Accommodation Management System Architecture

This document separates the **implemented system** from the **project brief**. Labels
`(Current)`, `(Planned)`, and `(Proposed)` describe implementation status, not priority.
`TBD` means the repository and brief do not establish an answer.

## 1. System Overview & Goals

The project is intended to replace manual coordination of company accommodation for
employees travelling to another office. The current application lets administrators
manage apartments and book individual beds for named occupants. Employees can browse
apartments and check availability; employee self-booking and approval workflows are not
implemented.

The immediate goals are:

- Keep apartment, flat, room, and bed availability in one system.
- Show availability over a selected stay range.
- Prevent overlapping reservations for the same bed through the booking service.
- Keep the React UI, HTTP API, and persisted data in separate layers.

**Not implemented:** authentication, approval or waitlist processing, feedback, audit
history, and booking notification delivery. Microsoft Entra ID and Outlook/SIM flows
remain design inputs, not working integrations.

## 2. High-Level Architecture

```mermaid
flowchart LR
  Browser[Employee or admin browser]
  React[React SPA<br/>React Router]
  Vite[Vite development server<br/>/api proxy]
  API[FastAPI application]
  Routers[API routers]
  Controllers[Admin controllers]
  Services[Service functions]
  ORM[SQLAlchemy models and sessions]
  DB[(PostgreSQL)]
  Entra[Microsoft Entra ID<br/>Planned]
  Email[Email service / SMTP<br/>Planned]

  Browser --> React
  React -->|HTTP JSON| Vite
  Vite -->|Development proxy| API
  React -.->|OIDC sign-in (Planned)| Entra
  API --> Routers
  Routers --> Controllers
  Controllers --> Services
  Services --> ORM
  ORM --> DB
  Services -.->|Booking notification (Planned)| Email
```

In development, Vite forwards `/api` requests to FastAPI on `localhost:8000`
([`frontend/vite.config.js`](frontend/vite.config.js)). React Router renders
`/apartments` and `/employee-view`; the old standalone “Book a property” page is removed.
The API uses SQLAlchemy sessions configured from `DATABASE_URL`
([`backend/app/core/database.py`](backend/app/core/database.py)).

Only the PostgreSQL connection is an implemented external-system integration.
Entra and email are shown as planned because the brief requests them but the application
does not currently call them.

## 3. Tech Stack & Rationale

| Area | Current technology | Why it is used |
|---|---|---|
| Frontend | React, Vite, React Router | Component-based SPA with client-side routes and fast local development. |
| API | Python, FastAPI | Typed HTTP endpoints and request/response validation via Pydantic. |
| Persistence | SQLAlchemy 2.x | Maps the apartment hierarchy and booking records to relational tables. |
| Schema changes | Alembic | Keeps database changes versioned and reviewable. |
| Database | PostgreSQL, Psycopg | Relational constraints and transactions support consistent inventory and bookings. |
| UI icons | lucide-react | Shared icon components used by the SPA. |

Microsoft Entra, SMTP, a queue, and deployment platform are **not current integrations**.
Their eventual choices and operating model are **TBD**.

## 4. Codebase & Directory Structure

The relevant source layout is:

```text
.
├── ARCHITECTURE.md
├── DESIGN.md                         # Design notes; includes unimplemented target behavior
├── backend/
│   ├── app/
│   │   ├── api/                      # FastAPI route definitions
│   │   ├── controller/admin/         # HTTP error mapping and orchestration
│   │   ├── core/database.py          # DATABASE_URL and SQLAlchemy session factory
│   │   ├── models/                   # Apartment, Flat, Room, RoomBooking
│   │   ├── schemas/                  # Pydantic request/response types
│   │   ├── services/                 # CRUD and booking operations
│   │   └── main.py                   # App, routers, request IDs, exception handlers
│   ├── alembic/versions/             # Versioned database migrations
│   ├── tests/                        # Apartment and booking tests
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api/apartments.js         # HTTP client for apartment and booking endpoints
    │   ├── components/sidebar/       # Role-filtered NavLink navigation
    │   ├── pages/admin/               # Apartment management and inline booking drawer
    │   ├── pages/employee/            # Apartment browsing and availability filters
    │   └── shared/                    # Role context, date and route helpers
    ├── .env.example
    ├── package.json
    └── vite.config.js
```

The implemented backend path is routers → admin controllers → services → SQLAlchemy
models/session. Pydantic schemas define input and output shapes. There is no separate
repository layer; services issue SQLAlchemy queries directly. This small layering keeps
HTTP concerns out of most service operations without adding a repository abstraction
that the current code does not need.

Frontend routes and the role-aware navigation are defined in
[`frontend/src/App.jsx`](frontend/src/App.jsx) and
[`frontend/src/components/sidebar/Sidebar.jsx`](frontend/src/components/sidebar/Sidebar.jsx).
The role is currently read from development Vite environment settings in
[`frontend/src/shared/hooks/useCurrentRole.jsx`](frontend/src/shared/hooks/useCurrentRole.jsx);
it is not authenticated identity.

## 5. Data Model & Storage

### Entity relationships

```mermaid
erDiagram
  APARTMENT ||--o{ FLAT : contains
  FLAT ||--o{ ROOM : contains
  ROOM ||--o{ ROOM_BOOKING : has_bed_reservations

  USER_PLANNED ||--o{ ROOM_BOOKING : "occupant link (planned)"
  USER_PLANNED ||--o{ FEEDBACK_PLANNED : posts
  APARTMENT ||--o{ FEEDBACK_PLANNED : receives
  USER_PLANNED ||--o{ AUDIT_LOG_PLANNED : acts

  APARTMENT {
    uuid id PK
    string name
    string address
    string city
    integer total_flats
    string gender_policy
    json amenities
    datetime created_at
    datetime updated_at
  }
  FLAT {
    uuid id PK
    uuid apartment_id FK
    string flat_number
    string flat_type
    integer bedrooms
  }
  ROOM {
    uuid id PK
    uuid flat_id FK
    string room_label
    integer capacity
  }
  ROOM_BOOKING {
    uuid id PK
    uuid room_id FK
    integer bed_number
    string occupant_name
    string employee_id
    string employee_email
    string gender
    date starts_on
    date ends_on
    datetime cancelled_at
  }
  USER_PLANNED {
    uuid id PK
    string email
    string full_name
    string role
    string gender
  }
  FEEDBACK_PLANNED {
    uuid id PK
    uuid user_id FK
    uuid apartment_id FK
    integer rating
    string comment
  }
  AUDIT_LOG_PLANNED {
    uuid id PK
    uuid actor_id FK
    string record_type
    string record_id
    json old_values
    json new_values
    datetime created_at
  }
```

Only `APARTMENT → FLAT → ROOM → ROOM_BOOKING` is implemented. Relationships involving
`USER_PLANNED`, `FEEDBACK_PLANNED`, or `AUDIT_LOG_PLANNED` are targets from the brief,
not existing database relationships. In particular, `RoomBooking.employee_id` is a
string, not a foreign key; `Apartment.created_by` is nullable and has no user foreign
key.

### Entities

| Entity | Status | Current fields and purpose |
|---|---|---|
| Apartment | Current | Name, optional address and Google Maps URL, city, declared flat count, Female/Male accommodation policy, amenities, room instructions, nullable `created_by`, timestamps. |
| Flat | Current | Belongs to an apartment; flat label/type, bedroom count, timestamps. New apartment creation creates flats and rooms together. |
| Room | Current | Belongs to a flat; room label and capacity. Each capacity unit is a selectable bed. |
| Room booking | Current | Reserves one `bed_number` in a room for a date interval; stores occupant name, employee ID, gender, email, timestamps, and nullable `cancelled_at`. |
| User | Planned | No user table/model or identity foreign keys exist. Entra claims, local roles, and gender source are TBD. |
| Feedback | Planned | No feedback model or endpoint exists. |
| Audit log | Planned | No audit model or write path exists. |

### Important constraints and booking rules

| Rule | Current behavior |
|---|---|
| Apartment identity | Unique index on `lower(trim(name))`; city is indexed. |
| Inventory values | `total_flats >= 0`; `flats.bedrooms >= 1`; `rooms.capacity >= 1`. Flat labels are unique within an apartment; room labels are unique within a flat. |
| Apartment category | The database and schemas allow `Female` or `Male`. This category is not currently enforced against a booking's gender. |
| Date interval | Check-in must be tomorrow or later for a new booking; checkout must be after check-in. Availability uses half-open overlap logic: `existing.starts_on < requested.ends_on` and `existing.ends_on > requested.starts_on`. |
| Bed capacity | A room with capacity N exposes bed numbers 1 through N. A booking reserves one bed, not a whole room or flat. |
| Double booking | The booking service locks the selected room row, checks for an overlapping active booking on that room and bed, then inserts and commits. This serializes requests through this service on PostgreSQL; there is no database exclusion constraint preventing conflicting rows inserted through another path. |
| Cancellation | `DELETE /apartments/{id}/bookings/{booking_id}` sets `cancelled_at`; availability excludes cancelled rows. |
| Apartment deletion | Current service deletes the apartment, with child inventory and bookings configured for cascading deletion. The brief's soft-delete/history-retention approach is not implemented. |
| Request hold and approval | Not implemented. Current successful booking POST immediately reserves a bed; a pending hold and admin approval flow are planned but need a state model and endpoints. |
| Server-side role and gender enforcement | Not implemented. The API must authenticate callers and enforce role and occupancy policy; the UI's apartment category is not a substitute. The gender source and exact compatibility rule are TBD. |
| Soft delete and audit | Proposed. Preserve apartment/flat history and write actor, timestamp, record, and old/new values in the same transaction. |
| Booking email | Proposed. Dispatch notifications only after the booking transaction commits so mail failures do not roll back a reservation. Retry/outbox strategy is TBD. |

## 6. Key Workflows & Request Lifecycle

### Login — planned

There is no login page, login endpoint, token, or Entra callback in the current code.
The following is a target flow, not current runtime behavior:

```mermaid
sequenceDiagram
  actor Employee
  participant Browser
  participant Entra as Microsoft Entra ID
  participant API as FastAPI
  participant DB as PostgreSQL
  Employee->>Browser: Start sign-in
  Browser->>Entra: OIDC authorization (Planned)
  Entra-->>Browser: Identity claims (Planned)
  Browser->>API: Send access token (Planned)
  API->>API: Validate token and map identity (Planned)
  API->>DB: Resolve user and role (Planned)
  API-->>Browser: Authenticated session (Planned)
```

### Search and availability — current

The SPA fetches the apartment list, requests availability for the chosen dates, and
filters the fetched list by city and name. The API list is paginated (`limit`/`offset`);
the current SPA requests at most 100 records. Availability is returned per apartment.

```mermaid
sequenceDiagram
  actor User
  participant UI as React SPA
  participant API as FastAPI
  participant Service as Booking service
  participant DB as PostgreSQL
  User->>UI: Choose location and dates
  UI->>API: GET /apartments?limit=100
  API-->>UI: Apartment list
  UI->>API: GET /apartments/availability?starts_on&ends_on
  API->>Service: Calculate overlapping occupied beds
  Service->>DB: Query apartments, rooms, and matching bookings
  DB-->>Service: Inventory and overlapping rows
  Service-->>API: Total, booked, and available bed counts
  API-->>UI: Availability by apartment
  UI-->>User: Filtered apartments and availability
```

### Admin booking for an employee — current immediate reservation

The admin apartment details view opens an inline drawer, rechecks dates, and lets the
admin select an available bed. The booking form submits occupant name, employee ID,
email, and gender. The API creates an active reservation immediately; it does not create
a pending request.

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Apartment details and booking drawer
  participant API as FastAPI
  participant Service as Booking service
  participant DB as PostgreSQL
  Admin->>UI: Open Book now and choose dates
  UI->>API: GET /apartments/{id}/bookings?starts_on&ends_on
  API-->>UI: Existing overlapping bookings
  Admin->>UI: Select bed and enter occupant details
  UI->>API: POST /apartments/{id}/bookings
  API->>Service: Validate and create reservation
  Service->>DB: Lock room; check bed/date overlap
  Service->>DB: Insert booking and commit
  DB-->>Service: Committed booking
  Service-->>API: Booking record
  API-->>UI: 201 Created or 409 Conflict
```

The API receives occupant data but has no authenticated caller identity, so it cannot
currently determine whether the caller is an employee booking for self or an admin
booking for someone else.

### Approve or reject a booking — planned

There is no approval endpoint or booking status field today.

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Admin UI (Planned)
  participant API as FastAPI (Planned)
  participant Service as Booking service (Planned)
  participant DB as PostgreSQL
  Admin->>UI: Review pending requests
  UI->>API: Approve or reject request
  API->>Service: Check admin role and transition
  Service->>DB: Update status and decision metadata
  Service-->>API: Decision (Planned)
  API-->>UI: Updated request
```

### Employee self-booking — not currently available

The employee page in `frontend/src/pages/employee/EmployeeProperties.jsx` provides
location, date, and name filters and shows availability. It has no booking action. A
future self-booking path would need authenticated identity and server-side authorization;
reuse of the current booking API alone would not establish who the employee is.

### Edit/delete and audit history — mutation current, audit planned

Apartment creation, updates, and deletion are exposed through `/apartments` routes.
Updates and deletes commit through service functions, but no old/new value or actor
record is written. The same-transaction audit insert below is a target design.

```mermaid
sequenceDiagram
  actor Admin
  participant UI as React SPA
  participant API as FastAPI
  participant Service as Apartment service
  participant DB as PostgreSQL
  Admin->>UI: Edit or delete apartment
  UI->>API: PATCH or DELETE /apartments/{id}
  API->>Service: Validate and perform mutation
  Service->>DB: Begin transaction
  Service->>DB: Update or delete record
  Service-->>DB: Insert actor, timestamp, old/new values (Planned)
  Service->>DB: Commit transaction
  API-->>UI: Success or mapped error
```

### Booking state

```mermaid
stateDiagram-v2
  [*] --> Active : POST succeeds (Current)
  Active --> Cancelled : DELETE sets cancelled_at (Current)
  [*] --> Pending : Request created (Planned)
  Pending --> Approved : Admin approves (Planned)
  Pending --> Rejected : Admin rejects (Planned)
  Pending --> Expired : Request timeout (Planned, duration TBD)
  Approved --> Cancelled : Cancellation policy TBD
```

## 7. External Integrations

| Integration | Status | Notes |
|---|---|---|
| PostgreSQL | Current | Database URL is read from `backend/.env`; Psycopg is the driver. |
| Microsoft Entra ID | Planned | No OIDC client, redirect/callback, token validation, or claims mapping exists. |
| Outlook via SIM | TBD | “SIM” and its effect on authentication are undefined. |
| Email/SMTP | Planned | SMTP-related packages are listed in `backend/requirements.txt`, but no notification sender or booking email workflow exists. |

## 8. Cross-Cutting Concerns

| Concern | Current implementation and boundary |
|---|---|
| Authorization | The React app chooses a development UI role using `VITE_APP_ROLE` and optional `VITE_SUPERADMIN_EMAIL`. `RequireRole` protects client routes only. FastAPI endpoints have no user authentication or role dependencies; these settings are not security controls. |
| Validation | Pydantic schemas validate apartment and booking payloads, dates, email syntax, and allowed gender strings. SQLAlchemy models/database constraints enforce key ranges and uniqueness. |
| Error handling | Controllers map known missing-resource and conflict conditions to HTTP errors. `backend/app/main.py` adds request IDs, logs unexpected/database exceptions, and maps database errors to 409/503/500. Development mode can expose underlying exception details; production mode returns generic text. |
| Transactions and concurrency | Booking creation takes a `SELECT ... FOR UPDATE` room-row lock, checks date overlap for the bed, inserts, and commits in the service. Apartment mutations also commit in their service functions. No audit insert shares these transactions today. |
| Logging and audit | Request IDs and exception tracebacks are logged. This is diagnostic logging, not an audit trail; actor attribution and old/new values are not stored. |
| Configuration and secrets | Backend uses `DATABASE_URL` and `APP_ENV` from `backend/.env`. Vite variables are public client configuration and must not contain secrets. `.env.example` files document local examples. |
| Security and privacy | Booking data includes occupant name, employee ID, email, gender, and stay dates. Booking read endpoints return these details. Without backend authentication/authorization, the API must not be treated as production-secure or exposed to untrusted clients. |
| Retention | Booking cancellation is timestamped, but apartment deletion is cascading physical deletion. No retention or audit policy is implemented. |

### Role and capability view

The first two columns are the brief's desired capabilities. The last column is what the
current code actually supports; UI-only development roles do not enforce server access.

| Capability | Employee (brief) | Admin (brief) | Current implementation |
|---|---|---|---|
| View available apartments | Yes | Yes | Both UI views can browse/filter and inspect date-based availability. API has no role checks. |
| Book accommodation | For self | For self/others | Admin UI can immediately reserve a bed for a named occupant. Employee UI is browse-only. |
| Post feedback | Yes | TBD | Not implemented. |
| Add/edit/delete apartments | No | Yes | Admin UI and API routes exist; API does not authenticate or authorize. |
| Approve bookings | No | Yes | Not implemented. |
| Superadmin view | Not in brief | Not in brief | Development-only UI role can view both route families; no backend superadmin identity exists. |

## 9. Deployment & Infrastructure

The repository contains no Dockerfile, Compose file, CI workflow, or production hosting
configuration. Local development is documented in `backend/README.md`:

- PostgreSQL is expected to be reachable at the configured `DATABASE_URL`; the example
  mentions a Docker-managed database, but that container configuration is not in this
  repository.
- Apply schema changes with Alembic from `backend/`.
- Run FastAPI with Uvicorn on port 8000 and Vite on port 5173.
- Vite proxies `/api` to FastAPI during development.

Production hosting, TLS, frontend static hosting, API/database networking, backups,
secrets management, and BrowserRouter history fallback are **TBD**.

## 10. Architectural Decision Records & Trade-offs

| Decision | Context | Consequence |
|---|---|---|
| React SPA with client-side routes | The UI has separate admin apartment and employee browsing views. | Navigation is quick and shared components can be reused; production hosting must provide SPA fallback for deep links. |
| FastAPI + Pydantic boundary schemas | Requests need validation before business operations. | Invalid payloads are rejected at the API boundary; schemas and ORM models remain separate. |
| SQLAlchemy with Alembic | Inventory and bookings are relational and evolve over time. | Constraints and migrations are reviewable; schema changes require a migration rather than editing only a model. |
| Bed-level booking granularity (Current) | Availability is tracked per room capacity unit. | Exact bed occupancy is possible; this differs from the brief's flat request and leaves approval/granularity decisions unresolved. |
| Half-open stay intervals (Current) | Adjacent bookings should be allowed when checkout equals the next check-in. | Overlap checks use `existing.starts_on < requested.ends_on` and `existing.ends_on > requested.starts_on`. |
| Lock a room row during booking (Current) | Concurrent requests must not pass the service overlap check simultaneously. | PostgreSQL serializes bookings in the same room through this service, at the cost of locking other beds in that room too. A database exclusion constraint remains a stronger proposed backstop. |
| Development-only role selection (Current) | UI work can proceed before identity integration. | Makes local role views testable; must be replaced with authenticated claims and server-side authorization before production. |
| Entra provider boundary (Proposed) | The brief asks for provider changes not to affect business logic. | Introduce an identity adapter only when authentication is implemented; there is no such interface in the current code. |
| Soft deletion and transactional audit (Proposed) | The brief requires historical retention and traceability. | Would preserve records and change history but requires schema, service, and retention-policy design not present today. |

## Known Limitations

- There is no sign-in, user table, backend authorization, or trusted caller identity.
- Employees can view availability but cannot create a booking from the employee UI.
- A successful booking is immediately active; there are no pending, approved, rejected, or
  waitlisted states.
- The apartment gender category is not checked against occupant gender by the booking
  service.
- Feedback, audit history, email delivery, and booking approval endpoints are absent.
- Apartment deletion cascades through inventory and bookings instead of preserving
  historical records.
- `Apartment.total_flats` is a declared count; availability derives capacity from actual
  flat/room rows. The create schema checks counts when nested flats are supplied, but can
  also accept `flats=None`.

## Open Questions

### Brief-to-code mismatches

- The brief specifies Microsoft Entra login and provider-swappable authentication; no
  authentication code exists. How should this be delivered?
- The brief says employees may book for themselves; the employee UI currently only
  browses. Should employees create requests or direct reservations?
- The brief requires admin approval and a waitlist hold; current `POST` creates an
  immediately active bed reservation. Which lifecycle is intended?
- The brief describes requesting a flat; the current model reserves a single bed within a
  room. Are bookings made per bed, per room, or per flat?
- The brief says female occupants must be isolated from male occupants. Where does gender
  come from? Do not assume Microsoft Entra supplies it. Should the apartment category
  constrain every booking, or should the first occupant lock the flat for those dates?
- The brief says admin booking sends an email. SMTP packages exist, but there is no sender
  or notification path. Who receives notifications and what events should send them?
- Feedback and audit logging appear in the brief and `DESIGN.md`, but have no models or
  endpoints. Are these part of the current delivery scope?
- The brief recommends soft delete, while the current schema cascades deletes. What should
  happen to existing bookings when a flat is edited or deleted?

### Decisions still needed

- What is “SIM”, and how does it change the login flow?
- How are admins assigned: an Entra app role or a role stored in our database?
- Does a pending request block the whole flat, even if rooms or beds are still free?
- How long can a request stay pending before it expires?
- Do bookings made by an admin need approval?
- Is the employee notified of approval or rejection?
- Can bookings be cancelled or changed, and by whom?
- What should be the source of truth for apartment gender eligibility and occupant gender?
- What database, hosting environment, email service, and operational ownership are
  intended for production?

## Maintaining This Document

Update `ARCHITECTURE.md` in the same pull request as any architectural change. Recheck
paths and implementation labels against the code; move items from **Planned** or
**Proposed** to **Current** only after the behavior and relevant tests exist.
