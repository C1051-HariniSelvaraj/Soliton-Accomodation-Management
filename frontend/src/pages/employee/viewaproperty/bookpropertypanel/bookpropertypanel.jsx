import { useEffect, useRef, useState } from 'react'
import {
  CircleAlert,
  CircleCheck,
  ExternalLink,
  LoaderCircle,
  MapPin,
  X,
} from 'lucide-react'
import { createSelfBooking, fetchRoomBookings } from '../../../../api/apartments.js'
import DateRangeFilter from '../../../../components/filters/date-range-picker/daterangefilter.jsx'
import BedPicker from './bedpicker/bedpicker.jsx'
import './bookpropertypanel.css'

const CONFLICT_CODES = new Set(['BED_ALREADY_BOOKED', 'BOOKED_AT_SAME_TIME'])

// First come, first served: the server decides who got the bed.
function getBookingErrorMessage(error) {
  switch (error?.code) {
    case 'BED_ALREADY_BOOKED':
      return 'This bed is already booked for these dates. Please choose another bed or other dates.'
    case 'BOOKED_AT_SAME_TIME':
      return 'Someone else booked this bed at the same moment as you. We have refreshed the availability. Please choose another bed.'
    case 'ALREADY_HAS_BOOKING':
      return 'You already have a booking for these dates. Please choose different dates, or cancel your existing booking first.'
    case 'TRY_AGAIN':
      return 'We could not complete your booking this time. Please try again.'
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'Unable to book this bed.'
  }
}

function countNights(startsOn, endsOn) {
  return Math.round((new Date(endsOn) - new Date(startsOn)) / 86400000)
}

function buildMapsLink(apartment) {
  if (apartment.google_maps_link) {
    return apartment.google_maps_link
  }
  const query = `${apartment.address ? `${apartment.address}, ` : ''}${apartment.city}`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

// Right-hand booking panel for employees. The employee only picks dates and a
// bed. Who is booking is decided by the server, never sent from here.
//
// - `flats` comes from the property details already loaded by the popup.
// - `startsOn` / `endsOn` are the dates chosen on the page (editable here).
// - `userGender` is optional. When given, it is only used to warn early. The
//   server always makes the real decision.
function BookPropertyPanel({ apartment, flats, startsOn, endsOn, userGender, onClose, onBooked }) {
  const dialogRef = useRef(null)
  const [dates, setDates] = useState({ startsOn, endsOn })
  const [bookings, setBookings] = useState(null)
  const [isLoadingBookings, setIsLoadingBookings] = useState(true)
  const [bookingsError, setBookingsError] = useState('')
  const [bookingsAttempt, setBookingsAttempt] = useState(0)
  const [selectedBed, setSelectedBed] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [confirmation, setConfirmation] = useState(null)

  const policy = apartment.gender_policy
  const genderMismatch = Boolean(userGender && policy && userGender !== policy)
  const nights = countNights(dates.startsOn, dates.endsOn)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setIsLoadingBookings(true)
    setBookingsError('')

    fetchRoomBookings(apartment.id, dates.startsOn, dates.endsOn, { signal: controller.signal })
      .then((result) => setBookings(result))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setBookings(null)
          setBookingsError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingBookings(false)
        }
      })

    return () => controller.abort()
  }, [apartment.id, dates.startsOn, dates.endsOn, bookingsAttempt])

  function reloadBookings() {
    setBookingsAttempt((attempt) => attempt + 1)
  }

  function handleDatesChange(nextDates) {
    setDates(nextDates)
    setSelectedBed(null)
    setErrorMessage('')
  }

  async function handleBook() {
    if (!selectedBed || isSaving) {
      return
    }

    setIsSaving(true)
    setErrorMessage('')
    try {
      await createSelfBooking(apartment.id, {
        room_id: selectedBed.roomId,
        bed_number: selectedBed.bedNumber,
        starts_on: dates.startsOn,
        ends_on: dates.endsOn,
      })
      setConfirmation({ ...selectedBed, ...dates })
      setSelectedBed(null)
      reloadBookings()
      onBooked?.()
    } catch (error) {
      setErrorMessage(getBookingErrorMessage(error))
      if (CONFLICT_CODES.has(error?.code)) {
        setSelectedBed(null)
        reloadBookings()
      }
      
    } finally {
      setIsSaving(false)
    }
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) {
      return
    }
    const bounds = event.currentTarget.getBoundingClientRect()
    const clickedOutside = event.clientX < bounds.left
      || event.clientX > bounds.right
      || event.clientY < bounds.top
      || event.clientY > bounds.bottom
    if (clickedOutside) {
      event.currentTarget.close()
    }
  }

  return (
    <dialog
      aria-labelledby="book-panel-heading"
      className="book-panel"
      onClick={handleBackdropClick}
      onClose={onClose}
      ref={dialogRef}
    >
      <header className="book-panel-header">
        <div>
          <h2 id="book-panel-heading">Book a bed</h2>
          <p>{apartment.name}</p>
        </div>
        <button
          aria-label="Close booking panel"
          className="book-panel-close"
          onClick={() => dialogRef.current?.close()}
          type="button"
        >
          <X aria-hidden="true" />
        </button>
      </header>

      {confirmation ? (
        <div className="book-panel-body">
          <div className="book-panel-success" role="status">
            <CircleCheck aria-hidden="true" />
            <h3>Booking confirmed</h3>
            <p>
              Bed {confirmation.bedNumber}, {confirmation.roomLabel}, Flat {confirmation.flatNumber}
            </p>
            <p>{apartment.name}</p>
            <p>{confirmation.startsOn} to {confirmation.endsOn}</p>
          </div>
          <div className="book-panel-actions">
            <button
              className="book-panel-primary"
              onClick={() => dialogRef.current?.close()}
              type="button"
            >
              Done
            </button>
            <button
              className="book-panel-secondary"
              onClick={() => setConfirmation(null)}
              type="button"
            >
              Book another bed
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="book-panel-body">
            <section aria-labelledby="book-panel-type-heading" className="book-panel-section">
              <h3 id="book-panel-type-heading">Accommodation type</h3>
              {policy && (
                <span className={`book-panel-policy book-panel-policy-${policy.toLowerCase()}`}>
                  {`${policy} accommodation`}
                </span>
              )}
              {policy && (
                <p className="book-panel-note">
                  Only {policy.toLowerCase()} employees can book a bed here.
                </p>
              )}
              {genderMismatch && (
                <p className="book-panel-warning" role="alert">
                  <CircleAlert aria-hidden="true" />
                  Your profile does not match this accommodation type, so you cannot book here.
                </p>
              )}
            </section>

            <section aria-labelledby="book-panel-location-heading" className="book-panel-section">
              <h3 id="book-panel-location-heading">Location</h3>
              <p className="book-panel-address">
                <MapPin aria-hidden="true" />
                <span>
                  {apartment.address ? `${apartment.address}, ` : ''}
                  {apartment.city}
                </span>
              </p>
              <a
                className="book-panel-map-link"
                href={buildMapsLink(apartment)}
                rel="noopener noreferrer"
                target="_blank"
              >
                View on Google Maps
                <ExternalLink aria-hidden="true" />
              </a>
            </section>

            <section aria-labelledby="book-panel-dates-heading" className="book-panel-section">
              <h3 id="book-panel-dates-heading">Stay dates</h3>
              <DateRangeFilter
                endsOn={dates.endsOn}
                hint="Check-out day is not counted as an occupied night."
                idPrefix="book-panel"
                onChange={handleDatesChange}
                startsOn={dates.startsOn}
              />
            </section>

            <section aria-labelledby="book-panel-bed-heading" className="book-panel-section">
              <h3 id="book-panel-bed-heading">Choose a bed</h3>
              {bookingsError ? (
                <div className="book-panel-state book-panel-state-error" role="alert">
                  <CircleAlert aria-hidden="true" />
                  <p>{bookingsError}</p>
                  <button className="book-panel-secondary" onClick={reloadBookings} type="button">
                    Try again
                  </button>
                </div>
              ) : (
                <>
                  <div aria-hidden="true" className="book-panel-legend">
                    <span><i className="book-panel-legend-available" />Available</span>
                    <span><i className="book-panel-legend-booked" />Booked</span>
                    {isLoadingBookings && (
                      <span className="book-panel-loading">
                        <LoaderCircle className="book-panel-spinner" />
                        Checking availability…
                      </span>
                    )}
                  </div>
                  <BedPicker
                    bookings={bookings}
                    disabled={isLoadingBookings || isSaving || genderMismatch}
                    flats={flats}
                    onSelect={(bed) => {
                      setSelectedBed(bed)
                      setErrorMessage('')
                    }}
                    selectedBed={selectedBed}
                  />
                </>
              )}
            </section>
          </div>

          {errorMessage && (
              <p className="book-panel-error" role="alert">
                <CircleAlert aria-hidden="true" />
                {errorMessage}
              </p>
            )}

          <footer className="book-panel-footer">
            <div className="book-panel-summary">
              {selectedBed ? (
                <>
                  <strong>
                    Bed {selectedBed.bedNumber}, {selectedBed.roomLabel}, Flat {selectedBed.flatNumber}
                  </strong>
                  <span>
                    {dates.startsOn} to {dates.endsOn} · {nights} night{nights === 1 ? '' : 's'}
                  </span>
                </>
              ) : (
                <span>Select a bed to continue.</span>
              )}
            </div>
            <button
              className="book-panel-primary"
              disabled={!selectedBed || isSaving || genderMismatch || isLoadingBookings}
              onClick={handleBook}
              type="button"
            >
              {isSaving ? 'Booking…' : 'Book this bed'}
            </button>
          </footer>
        </>
      )}
    </dialog>
  )
}

export default BookPropertyPanel
