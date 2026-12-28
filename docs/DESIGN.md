# Accommodation Management System: Design & Data Flow

Stack: React (frontend) · FastAPI (API) · SQLAlchemy 2.0 + Alembic (ORM/migrations) · PostgreSQL

## 1. Roles

| Role | Can do |
|---|---|
| **Admin** | Create/edit apartments, flats, rooms; approve/reject bookings; view feedback |
| **Employee** | Search by location and dates; request a booking; cancel own request; post feedback |

Auth scope for now: **login only**. No register page. Users are seeded directly in the DB.

## 2. High-level architecture

**Client**

- React SPA

**Backend (FastAPI)**

- Routers / API layer
- Service layer: booking rules and gender lock
- Auth provider interface
- Notification service
- SQLAlchemy repositories

**External systems**

- PostgreSQL
- SMTP server

**Request flow**

1. The React SPA sends JWT-authenticated REST/JSON requests to the API routers.
2. Routers pass authentication work to the auth provider.
3. Routers pass business operations to the service layer.
4. The service layer uses SQLAlchemy repositories to access PostgreSQL.
5. The service layer sends notification events to the notification service, which sends asynchronous email through SMTP.
6. The auth provider also uses the repositories to read and verify users.

Layering rule: routers only parse/validate requests, **all business rules live in the service layer**, and DB access goes through repositories. Swapping the auth system later only touches the `AuthProvider` interface.

## 3. Data model

**Relationships**

- One user makes zero or more bookings.
- One user posts zero or more feedback entries.
- One apartment contains zero or more flats.
- One flat contains zero or more rooms.
- One room is associated with zero or more bookings.
- One apartment receives feedback from employees.

**Users**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `email` | string | Unique |
| `password_hash` | string | Hashed password |
| `full_name` | string |  |
| `role` | enum | `ADMIN` or `EMPLOYEE` |
| `gender` | enum | `MALE`, `FEMALE`, or `OTHER` |
| `is_active` | boolean |  |

**Apartments**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |
| `address` | string |  |
| `city` | string | Used for location search |
| `total_flats` | integer | Entered by the admin |
| `created_by` | UUID | Foreign key to `users.id` |

**Flats**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `apartment_id` | UUID | Foreign key to `apartments.id` |
| `flat_number` | string |  |
| `flat_type` | string | For example, `2BHK` or `3BHK` |
| `bedrooms` | integer |  |

**Rooms**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `flat_id` | UUID | Foreign key to `flats.id` |
| `room_label` | string |  |
| `capacity` | integer | Maximum number of people who can share the room |

**Bookings**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `employee_id` | UUID | Foreign key to `users.id` |
| `room_id` | UUID | Foreign key to `rooms.id` |
| `check_in` | date |  |
| `check_out` | date |  |
| `status` | enum | `PENDING`, `APPROVED`, `REJECTED`, or `CANCELLED` |
| `gender_snapshot` | enum | Employee gender at booking time |
| `decided_by` | UUID | Foreign key to `users.id` |
| `decided_at` | timestamp |  |
| `created_at` | timestamp |  |

**Feedback**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `employee_id` | UUID | Foreign key to `users.id` |
| `apartment_id` | UUID | Foreign key to `apartments.id` |
| `rating` | integer |  |
| `comment` | text |  |
| `created_at` | timestamp |  |

Notes:
- `total_flats` on the apartment is what the admin enters; the actual `FLATS` rows are the source of truth.
- A flat's gender restriction is **derived**, not stored: it is the gender of any active booking (PENDING or APPROVED) overlapping the requested dates. This avoids stale flags.
- `gender_snapshot` keeps the rule auditable even if a user's profile changes later.

## 4. Booking rules (enforced in the service layer + DB)

1. **Hold on request:** a `PENDING` booking occupies its slot. Others cannot book it ("waitlisted" from the employee's point of view).
2. **Capacity:** for a room and date range, overlapping `PENDING` + `APPROVED` bookings must stay ≤ `rooms.capacity`.
3. **Gender lock:** if any overlapping active booking in the same flat is by a female employee, only female employees may book into that flat for those dates (and vice versa for the first-booker rule below).
4. **Search filtering:** employees only see flats they're allowed to book. A male employee never sees flats locked to female occupants for the chosen dates.
5. **Approval:** admin moves `PENDING → APPROVED | REJECTED`. Rejection or cancellation releases the hold immediately.
6. **Concurrency safety:** booking creation runs in one transaction that does `SELECT ... FOR UPDATE` on the flat row, so two simultaneous requests can't both pass the capacity/gender checks. Date sanity is also guarded by a `CHECK (check_out > check_in)` constraint.

## 5. Data flows

### 5.1 Login (no registration)

1. The React user sends `POST email + password` to `FastAPI /auth/login`.
2. The login router calls the DB-backed `AuthProvider.authenticate(email, password)`.
3. The auth provider queries PostgreSQL for the user and password hash.
4. PostgreSQL returns the user record and password hash.
5. The auth provider verifies the password and returns the verified user or an authentication error.
6. FastAPI returns a JWT access token and role to the React user.
7. Later requests include `Authorization: Bearer <token>`, and route dependencies verify the user's role.

`AuthProvider` is an interface. Today it checks hashed passwords in `users`; later it can be replaced by SSO/LDAP/OAuth with no router changes.

### 5.2 Admin lists a property

1. The admin sends `POST /apartments` with name, address, city, and `total_flats`.
2. FastAPI inserts the apartment into PostgreSQL.
3. The admin sends `POST /apartments/{id}/flats` with flat number, type, and bedrooms.
4. FastAPI inserts the flat and returns `201 Created`.
5. The admin sends `POST /flats/{id}/rooms` with room label and capacity.
6. FastAPI inserts the room and returns `201 Created`.

### 5.3 Employee books, admin approves

1. The employee sends `GET /flats/available?city&check_in&check_out`.
2. The router passes the employee gender and dates to the booking service.
3. The service queries PostgreSQL for flats with free capacity that match the employee's gender compatibility.
4. PostgreSQL returns the filtered flat list to the employee.
5. The employee sends `POST /bookings` with `room_id`, `check_in`, and `check_out`.
6. The booking service begins a database transaction and locks the flat row.
7. The service checks room capacity and the flat gender lock.
8. When the rules pass, it inserts a `PENDING` booking and commits the transaction.
9. It sends a `booking_created` event to the notification service.
10. The notification service sends a new-request email to the admin as a FastAPI background task.
11. FastAPI returns `201 PENDING` to the employee.
12. When the rules fail, FastAPI returns `409 Conflict` with the reason.
13. The admin sends `PATCH /bookings/{id}` with `APPROVED` or `REJECTED`.
14. The booking service updates the status, `decided_by`, and `decided_at` fields.
15. The service sends a decision event to the notification service.
16. The notification service optionally emails the employee with the status update.

Email is sent **after commit**, via FastAPI `BackgroundTasks`, so an SMTP failure never rolls back or blocks a booking. If you need retries later, move this to a queue (Celery/RQ) without changing the service interface.

### 5.4 Feedback

Employee `POST /feedback` (apartment_id, rating, comment) → inserted into `feedback`. Admin reads via `GET /feedback?apartment_id=`. Optionally restrict to employees with an `APPROVED` booking there.

## 6. API surface (summary)

| Method | Path | Role |
|---|---|---|
| POST | `/auth/login` | public |
| GET | `/me` | any |
| POST/GET/PATCH | `/apartments`, `/apartments/{id}` | admin (GET: any) |
| POST/GET/PATCH | `/apartments/{id}/flats`, `/flats/{id}` | admin (GET: any) |
| POST | `/flats/{id}/rooms` | admin |
| GET | `/flats/available` | employee |
| POST | `/bookings` | employee |
| GET | `/bookings/mine` | employee |
| POST | `/bookings/{id}/cancel` | employee (own) |
| GET | `/bookings?status=PENDING` | admin |
| PATCH | `/bookings/{id}` | admin (approve/reject) |
| POST | `/feedback` | employee |
| GET | `/feedback` | admin |

## 7. Suggested project layout

```
backend/
  app/
    main.py
    core/         # config, security, deps
    auth/         # AuthProvider interface + DB implementation
    models/       # SQLAlchemy models
    schemas/      # Pydantic schemas
    repositories/
    services/     # booking_service.py (rules), notification_service.py
    routers/
    templates/email/
  alembic/
  scripts/seed_users.py   # seeds admin/employee rows (no register page)
  tests/
frontend/
  src/ (pages: Login, Search, MyBookings, AdminProperties, AdminApprovals, Feedback)
```

## 8. Open questions to confirm

1. **Booking granularity:** this design books a **room slot** (respecting how many people can share a room). If you instead want an employee to book a **whole flat**, `room_id` becomes `flat_id` and the capacity check simplifies.
2. **Gender lock rule for males:** I assumed the lock is symmetric (the first booker's gender locks the flat for those dates). If you only want a female-only lock, with male-occupied flats staying open to anyone, say so and rule 3 is relaxed.
3. **Waitlist behavior:** currently a PENDING booking just blocks others. If you want a true queue (the next person is auto-promoted when one is rejected), add a `queue_position` column.
4. **Admin email recipients:** one configured address, or all users with the ADMIN role?
