# Accommodation Management System Architecture

This document separates the **implemented system** from the **project brief**. Labels
`(Current)`, `(Planned)`, and `(Proposed)` describe implementation status, not priority.
`TBD` means the repository and brief do not establish an answer.

## 1. System Overview & Goals

The project is intended to replace manual coordination of company accommodation for employees travelling to another office. The current process invloves an employee requesting accomodation thrgh mail for accomodation in office apartments to an administrator and he/she checks up the accomodation and books a room in an apartment for the employee and send the details and confirmation to the employee via mail.
    The current application lets administrators
manage apartments by listing , editing them and book individual beds for named occupants. Employees can browse
apartments and check availability and book the flats for themselves .

The goals are:

The main goal is to **replace the manual process of asking an executive for office accommodation with a self-service system**.

- Self-service booking: employees can see available apartments by location and dates and request a stay themselves.
- Less manual work for admins.
- One source of truth: all apartments, flats, beds and bookings are kept in one place, with up-to-date availability.
- No booking conflicts: the system prevents double booking and enforces the gender specific occupancy rule.
- Visibility of stays: admins can see who is staying now or stayed earlier, filter the list and download it as CSV.
- Secure access: employees sign in with their company Microsoft account, and only admins can manage apartments.

<!-- **Not implemented:** authentication, approval or waitlist processing, feedback, audit
history, and booking notification delivery. Microsoft Entra ID and Outlook/SIM flows
remain design inputs, not working integrations. -->

## 2. High-Level Architecture
![alt text](image.png)

The frontend is a React app built with Vite. In development, Vite forwards `/api` requests to FastAPI on `localhost:8000` ([`frontend/vite.config.js`](frontend/vite.config.js)).

The FastAPI backend uses SQLAlchemy sessions configured from `DATABASE_URL`
([`backend/app/core/database.py`](backend/app/core/database.py)), with Alembic
managing schema changes. PostgreSQL runs in Docker.

Users sign in through Microsoft Entra using OIDC, selected by `AUTH_PROVIDER`.
The backend uses Microsoft Graph API to fetch employee data and send emails,
including booking confirmations and admin notifications.

  ## 3. Tech Stack & Rationale

  | Area | Current technology | Why it is used |
  |---|---|---|
  | Frontend | React, Vite, React Router | Component-based SPA with client-side routes and fast local development. |
  | API | Python, FastAPI | Typed HTTP endpoints and request/response validation via Pydantic. |
  | Persistence | SQLAlchemy 2.x | Maps the apartment hierarchy and booking records to relational tables. |
  | Schema changes | Alembic | Keeps database changes versioned and reviewable. |
  | Database | PostgreSQL, Psycopg | Relational constraints and transactions support consistent inventory and bookings. |
  | UI icons | lucide-react | Shared icon components used by the SPA. |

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

The backend follows a layered path: routers → admin controllers → services →
SQLAlchemy models and session. Pydantic schemas define input and output shapes,
and services query the database through SQLAlchemy. This keeps HTTP handling
separate from most service operations.

Frontend routes and role-aware navigation are defined in
[`frontend/src/App.jsx`](frontend/src/App.jsx) and
[`frontend/src/components/sidebar/Sidebar.jsx`](frontend/src/components/sidebar/Sidebar.jsx).
During development, the user's role is read from the Vite `.env` settings in
[`frontend/src/shared/hooks/useCurrentRole.jsx`](frontend/src/shared/hooks/useCurrentRole.jsx).
Login will be added when the application is integrated with SIM.

## 5. Data Model & Storage

### Entity relationships

```mermaid
erDiagram
  APARTMENT ||--o{ FLAT : contains
  FLAT ||--o{ ROOM : contains
  ROOM ||--o{ ROOM_BOOKING : has_bed_reservations

  USER ||--o{ ROOM_BOOKING : "occupant link (planned)"
  USER ||--o{ FEEDBACK : posts
  APARTMENT ||--o{ FEEDBACK : receives
  USER ||--o{ AUDIT_LOG : acts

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
    uuid user_id FK              // who the stay is for
    uuid booked_by FK
    integer bed_number
    string occupant_name
    string employee_id
    string employee_email
    string gender
    date starts_on
    date ends_on
    datetime cancelled_at
    datetime created_at
    datetime updated_at
  }
  
  USER {
    uuid id PK
    string employee_id UK 
    string email
    string full_name
    string role
    string gender
  }

  FEEDBACK {
    uuid id PK
    uuid user_id FK
    uuid apartment_id FK
    integer rating
    string comment
  }
  AUDIT_LOG {
    uuid id PK
    uuid actor_id FK
    string record_type
    string record_id
    json old_values
    json new_values
    datetime created_at
  }
```

Booking model
- A booking is one person, one bed, one date range. starts_on is the check-in night. ends_on is the check-out day and is not counted as an occupied night. So a stay 10 June to 12 June occupies nights 10 and 11, and another booking can start on 12 June.
user_id is the person who will stay. booked_by is the person who made the request. - 
- A booking is cancelled by setting cancelled_at, not by deleting the row. Active bookings are those where cancelled_at IS NULL.
- A bed is available for a range when no active booking on the same (room_id, bed_number) overlaps it. 

### Entities

| Entity | Current fields and purpose |
|---|---|---|
| Apartment |  Name, Google Maps URL, city, declared flat count, Female/Male accommodation policy, amenities, room instructions, nullable `created_by`, timestamps. |
| Flat |  Belongs to an apartment; flat number, bedroom count, timestamps. New apartment creation creates flats and rooms together. |
| Room |  Belongs to a flat; room label and capacity. Each capacity unit is a selectable bed. |
| Room booking |  Reserves one `bed_number` in a room for a date interval; stores occupant name, employee ID, gender, email, timestamps, and nullable `cancelled_at`. |
| User |  No user table/model or identity foreign keys exist. Entra claims, local roles, and gender source are TBD. |
| Feedback | user, apartment, rating, comment, timestamp.. |
| Audit log |  actor, action, record type and ID, old and new values, timestamp.|

### Important constraints and booking rules

| Rule | Current behavior |
|---|---|
## Important constraints and booking rules

| Rule | Behavior |
|---|---|
| Apartment identity | Apartment names are unique, ignoring case and surrounding spaces. City is indexed for search. |
| Inventory values | `total_flats >= 1`; `flats.bedrooms >= 1`; `rooms.capacity >= 1`. Flat numbers are unique within an apartment; room labels are unique within a flat. |
| Apartment category | Each apartment is either `Female` or `Male`. Only occupants whose gender matches the category can book a bed in it. Gender comes from the authenticated user's profile, not from a form field. |
| Date interval | Check-in must be tomorrow or later; checkout must be after check-in. The checkout day is not an occupied night. Two intervals overlap when `existing.starts_on < requested.ends_on` and `existing.ends_on > requested.starts_on`. |
| Bed capacity | A room with capacity N has beds 1 through N. A booking reserves one bed, never a whole room or flat. |
| Instant confirmation | A booking is confirmed as soon as it is saved. There is no approval step. |
| First come, first served | If two people try to book the same bed for overlapping dates at the same moment, the first request to lock the room wins. The second receives a conflict response (HTTP 409, code `BED_ALREADY_BOOKED`) and the UI shows a popup asking the user to choose another bed or dates. The popup refreshes availability and keeps the chosen dates. |
| Double booking | The booking service locks the room row, checks for an overlapping active booking on the same bed, then inserts and commits. A database exclusion constraint on `(room_id, bed_number, daterange(starts_on, ends_on))` where `cancelled_at IS NULL` rejects conflicting rows from any path. |
| Cancellation | `DELETE /apartments/{id}/bookings/{booking_id}` sets `cancelled_at`. Cancelled bookings are excluded from availability and kept for history. |
| Apartment deletion | Deleting an apartment is a soft delete. Its flats, rooms and bookings are kept for history, and it is hidden from search and closed to new bookings. |
| Role enforcement | Every API route requires an authenticated caller. Role is checked on the server: only admins create, edit or delete apartments; employees book and cancel within their own scope. |
| Audit | Create, update, delete and cancel actions write an audit row (actor, timestamp, record, old and new values) in the same transaction as the change. |
| Booking email | Notifications are sent only after the booking transaction commits, so a mail failure never rolls back a reservation. Retry strategy is TBD. |


Data and safety

Duplicate submit protection: the same user submitting the same bed and dates twice in a row should return the first booking, not an error or a second row.
Inactive users: when someone leaves the company, their future bookings should be cancelled or flagged.
Feedback: only allow it after a completed stay, one per booking, with a rating from 1 to 5.
Rate limiting on booking and login routes.
Personal data: the booking stores name, employee ID, email and gender can be viewed by the admin and the respective user.

## 6. Key Workflows & Request Lifecycle

### Login

Login is handled by **Microsoft Entra ID**. The app has no registration page and no passwords of its own. The React app signs the user in through Entra, and the FastAPI backend trusts only access tokens that it has validated itself. Authentication is stateless: the API creates no session, and the browser sends the token with every request.

```mermaid
sequenceDiagram
  actor Employee
  participant Browser
  participant Entra as Microsoft Entra ID
  participant API as FastAPI
  participant DB as PostgreSQL
  Employee->>Browser: Start sign-in
  Browser->>Entra: OIDC authorization 
  Entra-->>Browser: Identity claims 
  Browser->>API: Send access token 
  API->>API: Validate token and map identity 
  API->>DB: Resolve user and role 
  API-->>Browser: Authenticated session 
```

### Search and availability

- The SPA fetches the apartment list, requests availability for the chosen dates, and
filters the fetched list by city and name.
- Pages use `limit` and `offset`. The default `limit` is 20 and the API caps it at 100.
- The response contains `items`, `total` (the number of apartments matching the filters), `limit` and `offset`. The UI uses `total` to show the result count and page controls.
- Changing the city, search text or dates resets `offset` to 0.
- Pagination never happens in the browser. Filtering and sorting run on the server over the full result set, so every page is consistent.


### Admin booking for an employee 

- An admin opens an apartment from the details view and chooses **Book for others**, which opens an inline drawer. The admin picks the check-in and check-out dates, selects an available bed, and chooses the occupant type from a dropdown: **Employee** or **Guest**.

- If it is a employee , the admin enters the employee ID or work email. The drawer's **Verify** button shows the matched name, email and employee ID so the admin can confirm it is the right person.
- The API looks the employee up in **Microsoft Graph** and confirms the account exists and is enabled. Name, email and employee ID come from the directory and cannot be edited by the admin.

- No directory lookup is made for guests. The admin enters the guest's name, an email address , check in and check out dates and books them . A confirmation text is sent to the guest's mail.

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Apartment details and booking drawer
  participant API as FastAPI
  participant Service as Booking service
  participant Graph as Microsoft Graph
  participant DB as PostgreSQL
  participant Mail as Email service

  Admin->>UI: Open Book for others and choose dates
  UI->>API: GET /apartments/{id}/bookings?starts_on&ends_on
  API->>API: Validate token and require Admin role
  API-->>UI: Existing overlapping bookings
  Admin->>UI: Select an available bed and choose Employee or Guest

  opt Occupant is an employee (optional preview)
    Admin->>UI: Enter employee ID or email and click Verify
    UI->>API: POST /employees/lookup
    API->>Graph: Find user and check account is enabled
    Graph-->>API: Name, email, employee ID
    API-->>UI: Details to confirm
  end

  Admin->>UI: Submit booking
  UI->>API: POST /apartments/{id}/bookings
  API->>API: Validate token, require Admin, set booked_by from token
  API->>Service: Create reservation

  alt Occupant is an employee
    Service->>Graph: Look up employee again and confirm account is enabled
    Graph-->>Service: Name, email, employee ID
    Service->>Service: Use details entered by admin, no directory lookup
  end

  Service->>DB: Lock room and check bed and date overlap

  alt Bed is free
    Service->>DB: Insert booking and audit row, then commit
    DB-->>Service: Committed booking
    Service-->>API: Booking record
    API-->>UI: 201 Created
    Service->>Mail: Send notification after commit
  else Bed already taken
    Service-->>API: Conflict
    API-->>UI: 409 Conflict, popup asks to choose another bed
  end
```

### Viewing bookings

Booking timing is derived from the dates, as defined in "Live and past bookings". Who can see what depends on the role from the validated access token.

| Role | Can view | Scope |
|---|---|---|
| Employee | Their own bookings only | Live and upcoming, and past. The API filters by the user from the token and accepts no user ID in the request. |
| Admin | Every booking, for employees and guests | Live, upcoming, past and cancelled, across all apartments |

**Admin**
- `GET /bookings?scope=live|upcoming|past|cancelled` returns bookings across all apartments, paginated with `limit` and `offset`.
- Filters: apartment, flat, city, occupant type (employee or guest), employee ID or name, and a date range , status. The date range has no lower limit, so admins can look back at any period.
- Each row shows the occupant, apartment, flat, room and bed, dates, timing (upcoming, in progress, completed or cancelled), who booked it (`booked_by`) and when.
- Sorting: live and upcoming bookings by check-in date, soonest first. Past bookings newest first.
- Admins can open any bed in the apartment grid to see its booking details for the chosen dates.
- Bookings in soft-deleted apartments stay visible to admins.

**Employee**

An employee can see their own bookings split into **Live and upcoming** and **Past**, using the same derived timing rules as the admin view. The list is always filtered by the user from the token.


### Employee self-booking 

- The employee page has location, date and name filters and shows availability .Employees book beds for themselves. A booking is confirmed immediately, with no approval step.


**Identity**
- The API identifies the employee from the validated access token. The employee's name, email and employee ID come from their user record, and the booking form does not ask for them.
- `user_id` and `booked_by` are both set to the caller by the server. Neither is accepted from the request body, so nobody can book as someone else or read another person's bookings.


**Booking rules**
- The employee's gender must match the apartment's Female or Male category.
- Check-in must be tomorrow or later, and checkout must be after check-in.
- The employee picks one available bed for the chosen dates.
- The same employee cannot hold two beds for overlapping dates.
- Past bookings cannot be cancelled. An employee can cancel only their own upcoming or in-progress bookings.

**First come, first served**

The booking service locks the room row, then checks the bed for overlapping active bookings, then inserts and commits. The database also has an exclusion constraint on the bed and date range, which rejects any conflicting row from any path.


### Feedback

- An employee can post feedback only **after checkout**: the booking's `ends_on` is today or earlier, in the company time zone.
- Feedback is linked to a **booking** and not only to an apartment, so it is clear which stay it refers to.
- One feedback per booking. The booking must belong to the caller (`user_id` from the token) and must not be cancelled.
- Fields: rating from 1 to 5, comment (optional), timestamp.
- Guests have no user account, so they cannot post feedback. A stay booked for an employee by an admin counts, because it has a `user_id`.
- Feedback can't be edited or deleted by the employee after posting (to be confirmed). Admins can read feedback by apartment.


## 7. External Integrations

## 7. External Integrations

| Integration | Purpose and notes |
|---|---|
| PostgreSQL | Primary database. The connection URL is read from `backend/.env`, and Psycopg 3 is the driver. Alembic runs the migrations. |
| Microsoft Entra ID | Sign-in for all users through OIDC (authorization code flow with PKCE, using MSAL in the React app). The API validates the access token (signature, issuer, audience, expiry and scope), maps the `oid` claim to a local user, and reads the user's role from the Entra app roles in the token. |
| Microsoft Graph | Called by the backend only, never from the browser. Used to look up and validate employees when an admin books for them (name, email, employee ID, and whether the account is enabled), and to enrich a user's profile on first sign-in.|
| Email (SMTP) | Sends booking confirmations, and cancellation notices when an admin cancels someone's booking. Mail is sent only after the booking transaction commits, so a mail failure never rolls back a booking. SMTP host, credentials and sender address come from environment variables. |

## 8. Cross-Cutting Concerns

| Concern | Approach |
|---|---|
| Authentication | Users sign in with Microsoft Entra ID. The API is stateless: it validates the bearer access token on every request (signature, issuer, audience, expiry, scope) and maps the `oid` claim to a local user, creating the row on first sign-in. Routes depend only on a single `get_current_user` dependency, so the identity provider can change without touching business logic. |
| Authorization | Roles (`Admin`, `Employee`) come from Entra app roles in the token and are enforced by FastAPI dependencies on every route. `RequireRole` in React only controls navigation and is not access control. `VITE_APP_ROLE` and `DEV_AUTH_ENABLED` are local development switches: they are ignored in production builds, and the API refuses to start if the dev bypass is enabled outside development. |
| Validation | Pydantic schemas validate payloads, dates, email syntax and allowed values at the API boundary. Business rules (gender match, capacity, overlap, date limits) are validated in the service layer. Database constraints back them up: value ranges, uniqueness, `ends_on > starts_on`, and an exclusion constraint on overlapping active bookings for the same bed. |
| Error handling | Known conditions map to specific HTTP codes: 401 not signed in, 403 not allowed, 404 missing, 409 conflict (`BED_ALREADY_BOOKED`, `BOOKED_AT_SAME_TIME`, `ALREADY_HAS_BOOKING`, `FEEDBACK_EXISTS`), 422 rule violation (`GENDER_UNKNOWN`, `INVALID_DATES`, `STAY_NOT_COMPLETED`, `EMPLOYEE_NOT_FOUND`), 503 temporary failure (`TRY_AGAIN`, `DIRECTORY_UNAVAILABLE`). Every request gets a request ID that is returned in a response header and written to the logs. Development mode may expose exception details. Production returns generic text. |
| Transactions and concurrency | Booking creation runs in one transaction: lock the room row (`SELECT ... FOR UPDATE`), check the bed for overlap, insert the booking and its audit row, commit. The exclusion constraint rejects conflicting rows from any other path. Lock timeouts, deadlocks and serialization failures are retried up to 3 times by the service before returning 503. The database clock (`now()`) is used for `created_at` and for the "same moment" comparison, so several API containers agree. |
| Time zone | "Today" is evaluated on the backend in one configured company time zone (`COMPANY_TIMEZONE`). The browser clock is never used for date rules. |
| Pagination | List endpoints use `limit` and `offset` (default 20, maximum 100) and return `total`. Filtering, availability counts and ordering run on the server before the page is cut. |
| Logging and audit | Application logs are structured, written to stdout, and include the request ID. A separate audit trail stores actor, action, record, timestamp and old and new values for create, update, delete, cancel and admin-booking actions, written in the same transaction as the change. If the audit insert fails, the change is rolled back. |
| Notifications | Emails (booking confirmation, and notice when an admin books or cancels for someone) are sent only after the booking transaction commits, so a mail failure never rolls back a reservation. Retry or outbox strategy is TBD. |
| Security and privacy | Booking data includes name, employee ID, email, gender and stay dates. Occupant details are returned to admins only. Employees see only whether a bed is booked, and their own bookings in full. The API is served only over HTTPS, CORS allows only the frontend origin, and booking and login-related routes are rate limited. Microsoft Graph is called only from the backend, and directory lookups are admin-only, audited and limited to the fields needed. |
| Retention | Apartments are soft-deleted, and their flats, rooms and bookings are kept for history. Cancellations are timestamped, never deleted. Past bookings are read-only. How long personal data is kept before it is removed or anonymised is TBD. |

### Role and capability view

| Capability | Employee | Admin |
|---|---|---|
| Browse apartments and availability | Yes | Yes |
| Book a bed for themselves | Yes, instantly confirmed | Yes |
| Book a bed for another employee or a guest | No | Yes |
| View own bookings (live, upcoming, past) | Yes | Yes |
| View all bookings (live, upcoming, past, cancelled) | No | Yes |
| See other occupants' details | No | Yes |
| Cancel a booking | Own upcoming or in-progress bookings | Any upcoming or in-progress booking |
| Post feedback | Yes, after checkout, one per stay | No |
| Read feedback | No | Yes |
| Add, edit, delete (soft) apartments | No | Yes |

Bookings never need approval. Past bookings are read-only for everyone.

## 9. Deployment & Infrastructure

The system is deployed with **Docker**. Every component runs as a container, and the same images are used in every environment, with only the configuration changing.

### Containers

| Container | Image and purpose |
|---|---|
| `frontend` | Multi-stage build: Node builds the Vite app, and the static files are served by nginx. nginx falls back to `index.html` for every client-side route (so deep links like `/properties` and page refreshes work) and proxies `/api` to the backend. |
| `backend` | Python slim image running FastAPI with Uvicorn behind Gunicorn workers. Runs as a non-root user, listens on port 8000, exposes a `/health` endpoint, and logs to stdout. |
| `migrate` | A one-off container using the backend image that runs `alembic upgrade head` and exits. The backend starts only after it succeeds. |
| `db` | `postgres:16`, using a named volume for `/var/lib/postgresql/data` and a healthcheck (`pg_isready`). It is not published outside the Docker network in production. |

```mermaid
flowchart LR
    U[Browser] -- HTTPS --> P[Reverse proxy / TLS]
    P --> F[frontend: nginx + static React build]
    F -- /api --> B[backend: FastAPI]
    B --> D[(db: PostgreSQL 16<br/>named volume)]
    B -- token keys --> E[Microsoft Entra ID]
    B -- directory lookup --> G[Microsoft Graph]
    B -- notifications --> S[[SMTP server]]
    M[migrate: alembic upgrade head] --> D
```

### Build and configuration

- **Frontend variables are build-time.** `VITE_` values (Entra client ID, authority, API scope, API base URL) are compiled into the JavaScript during `docker build`, so they are passed as build arguments, and a change requires a rebuild. They are public by design.
- **Backend variables are runtime.** They are supplied to the container as environment variables, or as Docker secrets or a secret manager for sensitive values: database password, Graph client secret or certificate, and SMTP credentials.
- `APP_ENV=production` and `DEV_AUTH_ENABLED=false` in every deployed environment. The backend refuses to start otherwise.
- Images are tagged with the commit or release version and never rely on `latest`. Python dependencies are pinned in `requirements.txt`, and the frontend uses its lockfile.

### Environments

- **Local development:** a Compose file runs `db` with port 5432 published to the developer's machine. The backend and Vite dev server run on the host or in containers. Vite proxies `/api` to FastAPI on port 8000, and the dev server runs on port 5173.
- **Test / staging and production:** the full set of containers above, with the database port closed, secrets injected, and real Entra registrations for each environment.

### Operations

- **Startup order:** `db` healthy → `migrate` succeeds → `backend` healthy → `frontend`.
- **Migrations** run as part of every deployment and are written to be backward compatible with the previous version, so a rollback of the application image does not need a database rollback.
- **Health checks:** `/health` for liveness, and a readiness check that includes a database query.
- **Backups:** scheduled `pg_dump` (or continuous archiving) of the database volume, stored outside the Docker host, with a tested restore procedure. The destination and retention are TBD.
- **Scaling:** the API is stateless, so several backend containers can run behind the proxy. Booking correctness does not depend on a single instance, because the row lock and the exclusion constraint live in the database.
- **Logs:** all containers write to stdout, and the host or platform collects them.
- **Updates:** base images are rebuilt regularly for security patches.

### To be decided

Hosting target (single VM with Compose, or an orchestrator), container registry, TLS certificate management, backup destination, the monitoring and alerting stack, and the CI pipeline that builds, tests and publishes the images.

## 10. Architectural Decision Records & Trade-offs

| Decision | Context | Consequence |
|---|---|---|
| React SPA with client-side routes | Separate admin and employee views share many components. | Fast navigation and reuse. The web server must serve `index.html` for every path, which the nginx container does. |
| FastAPI with Pydantic boundary schemas | Requests need validation before business operations. | Invalid payloads are rejected at the API edge. Schemas and ORM models stay separate. |
| SQLAlchemy 2.0 with Alembic | Inventory and bookings are relational and evolve over time. | Constraints and migrations are reviewable. Every schema change needs a migration. |
| Microsoft Entra ID with stateless token validation | The company already uses Entra, and the API should not manage passwords or sessions. | No login or registration page. The API depends on Entra's signing keys, which it caches. A disabled user stays valid until their token expires, unless a local `is_active` check is also used. |
| Identity behind one `get_current_user` seam | Authentication details may change later. | Routes and services never read tokens. Replacing the identity provider changes one dependency. |
| Roles from Entra app roles, enforced on the server | Role checks must not depend on the browser. | Roles are managed in Entra. Every route declares its required role. |
| Microsoft Graph, backend only | Admins book for employees and need verified details. | Names, emails and employee IDs come from the directory. Graph has no gender field, so gender comes from the local user record. The Graph permission needs tenant admin consent. |
| Instant confirmation, no approval | Employees book for themselves and the first request should win. | No pending or waitlist states, so the model and the UI stay simple. Conflicts are handled by clear first-come-first-served errors. |
| Bed-level booking | Availability is tracked per room capacity unit. | Exact bed occupancy is possible. A booking is one person, one bed, one date range. |
| Half-open stay intervals | Back-to-back stays should be allowed. | Checkout day is not an occupied night. Overlap is `existing.starts_on < requested.ends_on` and `existing.ends_on > requested.starts_on`. |
| Row lock plus exclusion constraint | Concurrent requests must not double-book a bed. | The lock serializes requests per room, and also holds up other beds in the same room briefly. The exclusion constraint guarantees correctness even for writes outside the service. It needs the `btree_gist` extension. |
| Booking timing derived from dates | Live, upcoming and past views are needed. | Only Active and Cancelled are stored, so no nightly job is needed. The company time zone must be fixed. |
| Server-side filtering, sorting and offset pagination | Search must stay fast, and available apartments must be listed first across all pages. | One query returns availability, order and page together. Offset pages can shift if bookings change while a user is paging. Refreshing fixes it. |
| Soft delete and transactional audit | History and traceability are required. | Records are preserved and every change has an actor. Needs schema changes, an audit table and a retention policy. |
| Feedback tied to a completed booking | Feedback should refer to a real stay. | One feedback per booking, only after checkout. Guests cannot post, because they have no account. |
| Email after commit | A mail failure must not lose a booking. | A booking can succeed without the email being delivered. A retry or outbox strategy is TBD. |
| Docker deployment with nginx serving the SPA | The same images should run everywhere, and deep links must work. | Reproducible builds and a clear separation of config. Frontend settings are fixed at build time, so each environment needs its own build or a runtime config approach. |

## Known Limitations

- Offset pagination can repeat or skip an item if bookings change while a user pages through results.
- A disabled Entra user keeps API access until the access token expires (about an hour), unless a local `is_active` flag is also checked.
- There is no waitlist. If a bed is taken, the employee must pick another bed or other dates.
- The company uses a single time zone for all date rules.
- Booking depends on Microsoft Graph for employee bookings by admins. If Graph is unavailable, those bookings fail with 503 and unverified details are never accepted.
- Email delivery is best effort until a retry or outbox mechanism is added.
- `Apartment.total_flats` is a declared count. Availability derives capacity from the actual flat and room rows, and the two must be validated to match.

## Open Questions

### Identity and data

- Does the Entra tenant populate **`employeeId`**? If not, what is the source of the unique employee number?
- Are roles assigned directly as Entra app roles, or through groups?
- How quickly must a disabled user lose access: at token expiry, or immediately through a local check?

### Booking rules
- Can the same employee hold two beds for overlapping dates? (Assumed no.)
- Does the apartment's gender category apply to guests too? (Assumed yes.)
- Can an employee cancel a booking that is already in progress? (Assumed yes, for the remaining nights.)
- Is there a maximum stay length or a limit on how far ahead a booking can be made?
- Can admins book or cancel on the same day, and does that need an extra audit note?
- What happens to existing bookings when an admin edits or removes a flat or room? (Assumed blocked while upcoming or in-progress bookings exist.)


### Deployment
- Where is it hosted (single VM with Compose, or an orchestrator), and which container registry is used?
- Who manages TLS certificates, and where do secrets live?
- Where are database backups stored, how often, and for how long?

