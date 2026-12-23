import { useEffect, useState } from 'react'
import { BedDouble, CircleAlert, LoaderCircle, X } from 'lucide-react'
import { fetchRoomBookings } from '../../../api/apartments.js'
import { addOneDay, createInitialBookingDates, formatLocalDate } from '../../../shared/utils/bookingDates.js'
import BedGrid from '../bookproperty/apartmentbooking/BedGrid/BedGrid.jsx'
import BookingForm from '../bookproperty/apartmentbooking/BookingForm/BookingForm.jsx'

function ApartmentBookingPanel({ apartment, onClose }) {
  const [dates, setDates] = useState(createInitialBookingDates)
  const [bookingsResult, setBookingsResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [selectedBed, setSelectedBed] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const { startsOn, endsOn } = dates

  useEffect(() => {
    const controller = new AbortController()
    const request = { startsOn, endsOn, attempt }

    fetchRoomBookings(apartment.id, startsOn, endsOn, { signal: controller.signal })
      .then((bookings) => setBookingsResult({ ...request, bookings, error: '' }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setBookingsResult({ ...request, bookings: [], error: error.message })
        }
      })

    return () => controller.abort()
  }, [apartment.id, startsOn, endsOn, attempt])

  const bookingsAreCurrent = bookingsResult?.startsOn === startsOn
    && bookingsResult?.endsOn === endsOn
    && bookingsResult?.attempt === attempt
  const isLoading = !bookingsAreCurrent
  const error = bookingsAreCurrent ? bookingsResult.error : ''
  const bookings = bookingsAreCurrent && !error ? bookingsResult.bookings : []
  const minCheckInDate = addOneDay(formatLocalDate(new Date()))

  function changeDates(nextDates) {
    setDates(nextDates)
    setSelectedBed(null)
    setSuccessMessage('')
  }

  function refreshBookings() {
    setAttempt((currentAttempt) => currentAttempt + 1)
  }

  return (
    <aside aria-label="Book an apartment bed" className="apartment-booking-panel">
      <header className="apartment-booking-panel-heading">
        <div>
          <h3>Book a bed</h3>
          <p>Select an available bed for this employee.</p>
        </div>
        <span className={`apartment-booking-gender apartment-booking-gender-${apartment.gender_policy.toLowerCase()}`}>
          {apartment.gender_policy} accommodation
        </span>
        <button
          aria-label="Close booking panel"
          className="apartment-booking-close"
          onClick={onClose}
          type="button"
        >
          <X aria-hidden="true" />
        </button>
      </header>

      <section aria-label="Booking dates" className="apartment-booking-dates">
        <label>
          <span>Check-in</span>
          <input
            min={minCheckInDate}
            onChange={(event) => {
              const nextStartsOn = event.target.value
              if (!nextStartsOn) {
                return
              }
              changeDates({
                startsOn: nextStartsOn,
                endsOn: endsOn <= nextStartsOn ? addOneDay(nextStartsOn) : endsOn,
              })
            }}
            type="date"
            value={startsOn}
          />
        </label>
        <label>
          <span>Check-out</span>
          <input
            min={addOneDay(startsOn)}
            onChange={(event) => {
              const nextEndsOn = event.target.value
              if (nextEndsOn) {
                changeDates({
                  startsOn,
                  endsOn: nextEndsOn <= startsOn ? addOneDay(startsOn) : nextEndsOn,
                })
              }
            }}
            type="date"
            value={endsOn}
          />
        </label>
      </section>
      <p className="apartment-booking-date-hint">
        Availability is checked for these dates. Check-out day is not counted as an occupied night.
      </p>
      <div aria-label="Bed availability legend" className="booking-legend">
        <span><i className="bed-legend-available" />Available</span>
        <span><i className="bed-legend-booked" />Booked</span>
      </div>

      {successMessage && <p className="apartment-booking-success" role="status">{successMessage}</p>}

      {error ? (
        <div className="apartment-booking-state apartment-booking-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <p>{error}</p>
          <button onClick={refreshBookings} type="button">Retry</button>
        </div>
      ) : isLoading ? (
        <div aria-live="polite" className="apartment-booking-state">
          <LoaderCircle aria-hidden="true" className="apartment-booking-spinner" />
          <p>Checking bed availability…</p>
        </div>
      ) : apartment.flats.length === 0 ? (
        <div className="apartment-booking-state">
          <BedDouble aria-hidden="true" />
          <p>No beds are configured for this apartment yet.</p>
        </div>
      ) : (
        <>
          <BedGrid
            apartmentId={apartment.id}
            bookings={bookings}
            dateRangeValid={endsOn > startsOn}
            flats={apartment.flats}
            isLoadingBookings={isLoading}
            onBedSelect={(bed) => {
              setSelectedBed(bed)
              setSuccessMessage('')
            }}
            onBookingCancelled={refreshBookings}
            selectedBed={selectedBed}
          />
          {selectedBed && (
            <BookingForm
              apartmentId={apartment.id}
              dates={dates}
              fixedGender={apartment.gender_policy}
              key={`${selectedBed.roomId}-${selectedBed.bedNumber}`}
              onBookingAttempt={refreshBookings}
              onBookingCreated={() => {
                setSelectedBed(null)
                setSuccessMessage('The bed has been booked successfully.')
              }}
              onCancel={() => setSelectedBed(null)}
              selectedBed={selectedBed}
            />
          )}
        </>
      )}
    </aside>
  )
}

export default ApartmentBookingPanel
