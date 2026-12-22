import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  BedDouble,
  CircleAlert,
  LoaderCircle,
  MapPin,
} from 'lucide-react'
import {
  cancelRoomBooking,
  createRoomBooking,
  fetchApartment,
  fetchRoomBookings,
} from '../../../api/apartments.js'
import './BookApartmentDialog.css'

const GENDER_OPTIONS = [
  'Female',
  'Male',
  'Non-binary',
  'Other',
  'Prefer not to say',
]

function formatLocalDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addOneDay(dateString) {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + 1)
  return formatLocalDate(date)
}

function createInitialDates() {
  const startsOn = addOneDay(formatLocalDate(new Date()))
  return { startsOn, endsOn: addOneDay(startsOn) }
}

function BookApartmentDialog({ apartment, onClose }) {
  const dialogRef = useRef(null)
  const [details, setDetails] = useState(null)
  const [bookings, setBookings] = useState([])
  const [dates, setDates] = useState(createInitialDates)
  const [isLoadingDetails, setIsLoadingDetails] = useState(true)
  const [isLoadingBookings, setIsLoadingBookings] = useState(true)
  const [detailsError, setDetailsError] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')
  const [detailsAttempt, setDetailsAttempt] = useState(0)
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [selectedBed, setSelectedBed] = useState(null)
  const [occupantName, setOccupantName] = useState('')
  const [gender, setGender] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [actionError, setActionError] = useState('')
  const [cancelError, setCancelError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [cancellingBookingId, setCancellingBookingId] = useState(null)
  const [bookingToCancel, setBookingToCancel] = useState(null)
  const { startsOn, endsOn } = dates
  const dateRangeValid = endsOn > startsOn
  const minCheckInDate = addOneDay(formatLocalDate(new Date()))

  useEffect(() => {
    const controller = new AbortController()

    fetchApartment(apartment.id, { signal: controller.signal })
      .then((result) => {
        setDetails(result)
        setDetailsError('')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setDetailsError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingDetails(false)
        }
      })

    return () => controller.abort()
  }, [apartment.id, detailsAttempt])

  useEffect(() => {
    const controller = new AbortController()

    fetchRoomBookings(apartment.id, startsOn, endsOn, { signal: controller.signal })
      .then((result) => {
        setBookings(result)
        setAvailabilityError('')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setAvailabilityError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingBookings(false)
        }
      })

    return () => controller.abort()
  }, [apartment.id, startsOn, endsOn, availabilityAttempt])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  function handleStartsOnChange(event) {
    const nextStartsOn = event.target.value
    if (!nextStartsOn) {
      return
    }

    setDates((currentDates) => ({
      startsOn: nextStartsOn,
      endsOn: currentDates.endsOn <= nextStartsOn
        ? addOneDay(nextStartsOn)
        : currentDates.endsOn,
    }))
    setSelectedBed(null)
    setActionError('')
    setAvailabilityError('')
    setIsLoadingBookings(true)
  }

  function handleEndsOnChange(event) {
    const nextEndsOn = event.target.value
    if (!nextEndsOn) {
      return
    }

    setDates((currentDates) => ({
      ...currentDates,
      endsOn: nextEndsOn <= currentDates.startsOn
        ? addOneDay(currentDates.startsOn)
        : nextEndsOn,
    }))
    setSelectedBed(null)
    setActionError('')
    setAvailabilityError('')
    setIsLoadingBookings(true)
  }

  async function handleBookingSubmit(event) {
    event.preventDefault()
    if (!selectedBed) {
      return
    }

    setActionError('')
    setIsSaving(true)
    try {
      await createRoomBooking(apartment.id, {
        room_id: selectedBed.roomId,
        bed_number: selectedBed.bedNumber,
        occupant_name: occupantName.trim(),
        gender,
        employee_id: employeeId.trim(),
        starts_on: startsOn,
        ends_on: endsOn,
      })
      setOccupantName('')
      setGender('')
      setEmployeeId('')
      setSelectedBed(null)
      setIsLoadingBookings(true)
      setAvailabilityAttempt((attempt) => attempt + 1)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to book this bed.')
      setIsLoadingBookings(true)
      setAvailabilityAttempt((attempt) => attempt + 1)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleCancelBooking(bookingId) {
    setCancelError('')
    setCancellingBookingId(bookingId)
    try {
      await cancelRoomBooking(apartment.id, bookingId)
      setBookingToCancel(null)
      setIsLoadingBookings(true)
      setAvailabilityAttempt((attempt) => attempt + 1)
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : 'Unable to cancel this booking.')
    } finally {
      setCancellingBookingId(null)
    }
  }

  const isLoading = isLoadingDetails || isLoadingBookings
  const loadError = detailsError || availabilityError
  const flats = details?.flats ?? []

  return (
    <dialog
      aria-labelledby="book-apartment-heading"
      className="book-apartment-dialog"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect()
          const isOutside = event.clientX < bounds.left
            || event.clientX > bounds.right
            || event.clientY < bounds.top
            || event.clientY > bounds.bottom
          if (isOutside) {
            event.currentTarget.close()
          }
        }
      }}
      onClose={onClose}
      ref={dialogRef}
    >
      <header className="book-apartment-heading">
        <div className="book-apartment-heading-copy">
          <h2 id="book-apartment-heading">{apartment.name}</h2>
          <p>
            <MapPin aria-hidden="true" />
            {apartment.address ? `${apartment.address}, ` : ''}{apartment.city}
          </p>
        </div>
        <button
          aria-label="Back to properties"
          className="book-apartment-close"
          onClick={() => dialogRef.current?.close()}
          type="button"
        >
          <ArrowLeft aria-hidden="true" />
        </button>
      </header>

      <section aria-label="Booking dates" className="booking-date-range">
        <label>
          <span>Check-in</span>
          <input
            min={minCheckInDate}
            onChange={handleStartsOnChange}
            type="date"
            value={startsOn}
          />
        </label>
        <label>
          <span>Check-out</span>
          <input
            min={addOneDay(startsOn)}
            onChange={handleEndsOnChange}
            type="date"
            value={endsOn}
          />
        </label>
      </section>
      <p className="booking-date-hint">Check-out day is not counted as an occupied night.</p>

      <div aria-label="Bed availability legend" className="booking-legend">
        <span><i className="bed-legend-available" />Available</span>
        <span><i className="bed-legend-booked" />Booked</span>
      </div>

      {loadError ? (
        <div className="booking-state booking-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <p>{loadError}</p>
          <button
            className="booking-retry"
            onClick={() => {
              if (detailsError) {
                setIsLoadingDetails(true)
                setDetailsAttempt((attempt) => attempt + 1)
              }
              if (availabilityError) {
                setIsLoadingBookings(true)
                setAvailabilityAttempt((attempt) => attempt + 1)
              }
            }}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div aria-live="polite" className="booking-state">
          <LoaderCircle aria-hidden="true" className="booking-spinner" />
          <p>Loading rooms and bed availability…</p>
        </div>
      ) : flats.length === 0 ? (
        <div className="booking-state">
          <BedDouble aria-hidden="true" />
          <p>No room details are available for this property yet.</p>
        </div>
      ) : (
        <div className="booking-flats">
          {flats.map((flat) => (
            <section aria-label={`Flat ${flat.flat_number}`} className="booking-flat" key={flat.id}>
              <h3>Flat {flat.flat_number}</h3>
              {flat.rooms.length === 0 ? (
                <p className="booking-no-rooms">No bedrooms are recorded for this flat.</p>
              ) : (
                <div className="booking-rooms">
                  {flat.rooms.map((room) => {
                    const roomBookings = bookings.filter((booking) => booking.room_id === room.id)
                    const bookingByBed = new Map(
                      roomBookings.map((booking) => [booking.bed_number, booking]),
                    )

                    return (
                      <article className="booking-room" key={room.id}>
                        <div className="booking-room-heading">
                          <h4>{room.room_label}</h4>
                          <span>{room.capacity} bed{room.capacity === 1 ? '' : 's'}</span>
                        </div>
                        <div className="booking-bed-grid">
                          {Array.from({ length: room.capacity }, (_, index) => {
                            const bedNumber = index + 1
                            const booking = bookingByBed.get(bedNumber)
                            const isSelected = selectedBed?.roomId === room.id
                              && selectedBed.bedNumber === bedNumber
                            const bedLabel = `Bed ${bedNumber}, ${room.room_label}, Flat ${flat.flat_number}`
                            const occupantLabel = booking
                              ? `${booking.occupant_name}, ${booking.employee_id}, ${booking.gender}, ${booking.starts_on} to ${booking.ends_on}`
                              : undefined

                            return (
                              <div className="booking-bed-slot" key={bedNumber}>
                                <div
                                  aria-label={occupantLabel}
                                  className="booking-bed-control"
                                  role="group"
                                  tabIndex={booking ? 0 : undefined}
                                >
                                  <button
                                    aria-label={`${bedLabel}: ${booking ? 'booked' : 'available'}`}
                                    aria-pressed={isSelected}
                                    className={`booking-bed${booking ? ' booking-bed-booked' : ''}${isSelected ? ' booking-bed-selected' : ''}`}
                                    disabled={Boolean(booking) || !dateRangeValid || isLoadingBookings}
                                    onClick={() => {
                                      setSelectedBed({
                                        roomId: room.id,
                                        bedNumber,
                                        roomLabel: room.room_label,
                                        flatNumber: flat.flat_number,
                                      })
                                      setActionError('')
                                    }}
                                    type="button"
                                  >
                                    <BedDouble aria-hidden="true" />
                                    <span>Bed {bedNumber}</span>
                                  </button>
                                  {booking && (
                                    <div aria-hidden="true" className="booking-bed-tooltip">
                                      <span>
                                        {booking.occupant_name} · {booking.employee_id}
                                      </span>
                                      <span>{booking.gender}</span>
                                      <span>{booking.starts_on} to {booking.ends_on}</span>
                                    </div>
                                  )}
                                </div>
                                {booking && (
                                  <button
                                    className="booking-cancel-booking"
                                    disabled={Boolean(cancellingBookingId)}
                                    onClick={() => {
                                      setCancelError('')
                                      setBookingToCancel(booking)
                                    }}
                                    type="button"
                                  >
                                    Cancel booking
                                  </button>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {bookingToCancel && (
        <div className="booking-cancel-overlay">
          <section
            aria-describedby="booking-cancel-description"
            aria-labelledby="booking-cancel-heading"
            aria-modal="true"
            className="booking-cancel-confirmation"
            role="alertdialog"
          >
            <h3 id="booking-cancel-heading">Cancel this booking?</h3>
            <p id="booking-cancel-description">
              Cancel {bookingToCancel.occupant_name}’s booking
              ({bookingToCancel.employee_id}) from {bookingToCancel.starts_on} to{' '}
              {bookingToCancel.ends_on}? This will make the bed available again.
            </p>
            {cancelError && <p className="booking-cancel-error" role="alert">{cancelError}</p>}
            <div className="booking-cancel-actions">
              <button
                className="booking-cancel-confirm"
                disabled={cancellingBookingId === bookingToCancel.id}
                onClick={() => handleCancelBooking(bookingToCancel.id)}
                type="button"
              >
                {cancellingBookingId === bookingToCancel.id
                  ? 'Cancelling…'
                  : 'Confirm cancellation'}
              </button>
              <button
                autoFocus
                className="booking-cancel-keep"
                disabled={Boolean(cancellingBookingId)}
                onClick={() => setBookingToCancel(null)}
                type="button"
              >
                Keep booking
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedBed && (
        <form className="room-booking-form" onSubmit={handleBookingSubmit}>
          <h3>
            Book Bed {selectedBed.bedNumber}, {selectedBed.roomLabel}, Flat {selectedBed.flatNumber}
          </h3>
          <div className="room-booking-form-grid">
            <label>
              <span>Person’s name</span>
              <input
                autoComplete="name"
                maxLength={255}
                onChange={(event) => setOccupantName(event.target.value)}
                required
                value={occupantName}
              />
            </label>
            <label>
              <span>Gender</span>
              <select onChange={(event) => setGender(event.target.value)} required value={gender}>
                <option disabled value="">Select gender</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Employee ID</span>
              <input
                autoComplete="off"
                maxLength={100}
                onChange={(event) => setEmployeeId(event.target.value)}
                required
                value={employeeId}
              />
            </label>
          </div>
          {actionError && <p className="booking-form-error" role="alert">{actionError}</p>}
          <div className="booking-form-actions">
            <button className="booking-submit" disabled={isSaving} type="submit">
              {isSaving ? 'Booking bed…' : 'Confirm booking'}
            </button>
            <button
              className="booking-cancel"
              disabled={isSaving}
              onClick={() => {
                setSelectedBed(null)
                setActionError('')
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {actionError && !selectedBed && (
        <p className="booking-form-error" role="alert">{actionError}</p>
      )}
    </dialog>
  )
}

export default BookApartmentDialog
