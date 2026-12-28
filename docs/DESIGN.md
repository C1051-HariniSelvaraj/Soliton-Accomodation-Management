# Accommodation Management System: Design

Stack: React (frontend) · FastAPI (API) · SQLAlchemy 2.0 + Alembic (ORM/migrations) · PostgreSQL

## 1. Goal
Replace manual booking through an executive with self-service booking of company office apartments for employees travelling to another city.

## 2. Roles

| Role | Can do |
|---|---|
| **Admin** | List, edit and delete apartments; book for employees and guests; view and download current and past stays; view feedback |
| **Employee** | Search by location and dates; book a bed; view and cancel own bookings; post feedback |

## 3. Login
![Login and booking flow](./design.drawio.svg)
- Microsoft Entra ID. No register page and no local passwords.
- Entra returns a code to the backend, which exchanges it for tokens.
- On first login, name and email are read from the ID token and saved in `users`, and the user enters their gender. Later logins use the stored details.
- Microsoft Graph is used only to look up an employee who has never logged in.

## 4. Admin pages

### 4.1 Overview (Apartments) page

**Modules**

| Module | Functionality |
|---|---|
| Summary cards | Apartments, flats, total capacity and available beds, with male/female split |
| Add property | Name, address, city, male/female category, flats (number, type), rooms and beds |
| Property grid | Name, location preview, booking count, free beds; fully booked properties go last |
| Live button | Everyone currently staying, across all apartments |
| Past button | Everyone who has stayed, across all apartments |

### 4.2 Property popup
Opens when the admin clicks a property.

- Booked and available summary.
- Flats and rooms, with one person icon per bed. Booked beds are greyed out.
- **Edit:** changes the property in the same popup.
- **Delete:** asks for confirmation. Blocked while current or upcoming bookings exist.
- **View current bookings:** people staying in this property now.
- **View past bookings:** people who have stayed in this property.
- **Book for others:** widens the popup and opens a panel on the right.

**Booking panel**
1. Choose check-in and check-out dates.
2. Select an available bed.
3. Choose Employee or Guest.
4. Enter name, email and gender, plus employee ID for employees.
5. Confirm. The booking is saved immediately.
6. Confirmation mail is sent to the mail of the respective individual.

### 4.3 Current and past bookings
The same table is used on the overview page (all apartments) and in a property popup (that property only).

- **Current:** check-in on or before today and check-out after today.
- **Past:** check-out on or before today.
- Cancelled bookings are excluded from both.

**Columns:** employee ID, name, email, gender, occupant type, city, apartment, flat, room, bed, check-in, check-out, booked by.

**Filters** (combinable)

| Filter | Type |
|---|---|
| City, apartment, flat, room, bed | Dropdowns, each narrowing the next |
| Check-in date, check-out date | Date ranges |
| Name or employee ID | Text search |
| Gender, occupant type, booked by | Dropdowns |

Includes **Clear filters**, sorting, pagination and **Download CSV** of all filtered rows, not only the visible page. In a property popup, the city and apartment filters are preset.

### 4.4 Feedback
View ratings and comments in respective property views by clicking on the feedbacks button. Admins have the ability to reply to the feedbacks.

## 5. Employee pages

| Modules | Functionality |
|---|---|
| Gender pop-up | Enter gender - only during first login|
| Search | Filter by city and dates; see only apartments matching own gender |
| Apartment details | Flats, rooms and free beds; book a bed for self |
| My bookings | Current, upcoming and past bookings; cancel current or upcoming |
| Feedback | Rating (1 to 5) and comment after check-out |

Employees never see other occupants' details.

## 6. Booking rules
- One booking is one person, one bed and one date range.
- Confirmed instantly, with no approval or waitlist. First come, first served.
- Gender must match the apartment's category.
- No overlapping bookings for the same bed, or for the same employee.
- The check-out day is free for the next booking.
- Booking locks the room row and checks overlap in one transaction; a database exclusion constraint backs this up.

## 7. Architecture

`React → Routers → Admin controllers / Services → SQLAlchemy → PostgreSQL`

- Business rules live in services. Employee routes call services directly.
- Authentication sits behind one interface.
- - Email (admin notification and booking confirmation) is sent through the Microsoft Graph API after commit.
- Edits and deletes are written to the audit log in the same transaction.

## 8. Data model

| Table | Fields |
|---|---|
| `users` | id, entra_oid, employee_id, email, full_name, role, gender, is_active , created_at |
| `apartments` | id, name, address, city, category, created_by, created_at , updated_at, deleted_at |
| `flats` | id, apartment_id, flat_number, flat_type, bedrooms |
| `rooms` | id, flat_id, room_label, capacity |
| `bookings` | id, room_id, bed_number, user_id (empty for guests), booked_by, occupant_type, name, email, employee_id(empty for guests), gender, check_in, check_out, status (CONFIRMED, CANCELLED), cancelled_at, created_at |
| `feedback` | id, booking_id, user_id, apartment_id, rating, comment, created_at |
| `audit_logs` | id, actor_id, action, record_type, record_id, old_values, new_values, created_at |

## 9. API summary

| Method | Path | Role |
|---|---|---|
| GET | `/auth/callback` | public |
| GET, PATCH | `/me` | any |
| GET | `/apartments`, `/apartments/{id}` | any |
| POST, PATCH, DELETE | `/apartments`, `/apartments/{id}` | admin |
| POST | `/bookings` | any (employees for self only) |
| GET | `/bookings/mine` | employee |
| POST | `/bookings/{id}/cancel` | owner or admin |
| GET | `/admin/stays?period=current\|past` | admin |
| GET | `/admin/stays/export` | admin |
| POST | `/feedback` | employee |
| GET | `/feedback` | admin |

## 10. ADR (Architecture Decision Records)
Record any future deviation from this design here.

-- can add booked date and time to the stays table

| ID | Date | Original design | Change | Reason | Impact |
|---|---|---|---|---|---|
| | | | | | |