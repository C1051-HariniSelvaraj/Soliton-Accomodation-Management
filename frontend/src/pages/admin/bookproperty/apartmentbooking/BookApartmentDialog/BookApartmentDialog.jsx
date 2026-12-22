import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  BedDouble,
  CircleAlert,
  LoaderCircle,
  MapPin,
} from 'lucide-react'
import { fetchApartment, fetchRoomBookings } from '../../../../../api/apartments.js'
import { addOneDay, formatLocalDate } from '../../../../../shared/utils/bookingDates.js'
import BedGrid from '../BedGrid/BedGrid.jsx'
import BookingForm from '../BookingForm/BookingForm.jsx'
import './BookApartmentDialog.css'

function BookApartmentDialog({ apartment, dates, onDatesChange, onClose }) {
  const dialogRef = useRef(null)
  const [details, setDetails] = useState(null)
  const [bookings, setBookings] = useState([])
  const [isLoadingDetails, setIsLoadingDetails] = useState(true)
  const [isLoadingBookings, setIsLoadingBookings] = useState(true)
  const [detailsError, setDetailsError] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')
  const [detailsAttempt, setDetailsAttempt] = useState(0)
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [selectedBed, setSelectedBed] = useState(null)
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

    onDatesChange((currentDates) => ({
      startsOn: nextStartsOn,
      endsOn: currentDates.endsOn <= nextStartsOn
        ? addOneDay(nextStartsOn)
        : currentDates.endsOn,
    }))
    setSelectedBed(null)
    setAvailabilityError('')
    setIsLoadingBookings(true)
  }

  function handleEndsOnChange(event) {
    const nextEndsOn = event.target.value
    if (!nextEndsOn) {
      return
    }

    onDatesChange((currentDates) => ({
      ...currentDates,
      endsOn: nextEndsOn <= currentDates.startsOn
        ? addOneDay(currentDates.startsOn)
        : nextEndsOn,
    }))
    setSelectedBed(null)
    setAvailabilityError('')
    setIsLoadingBookings(true)
  }

  function refreshBookings() {
    setIsLoadingBookings(true)
    setAvailabilityAttempt((attempt) => attempt + 1)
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
        <BedGrid
          apartmentId={apartment.id}
          bookings={bookings}
          dateRangeValid={dateRangeValid}
          flats={flats}
          isLoadingBookings={isLoadingBookings}
          onBedSelect={setSelectedBed}
          onBookingCancelled={refreshBookings}
          selectedBed={selectedBed}
        />
      )}

      {selectedBed && (
        <BookingForm
          apartmentId={apartment.id}
          dates={dates}
          key={`${selectedBed.roomId}-${selectedBed.bedNumber}`}
          onBookingAttempt={refreshBookings}
          onBookingCreated={() => setSelectedBed(null)}
          onCancel={() => setSelectedBed(null)}
          selectedBed={selectedBed}
        />
      )}
    </dialog>
  )
}

export default BookApartmentDialog
