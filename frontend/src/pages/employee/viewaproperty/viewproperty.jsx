import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  CalendarPlus,
  CircleAlert,
  ExternalLink,
  LoaderCircle,
  MapPin,
  X,
} from 'lucide-react'
import { fetchApartment, fetchRoomBookings } from '../../../api/apartments.js'
import BookPropertyPanel from './bookpropertypanel/bookpropertypanel.jsx'
import PropertyDetails from '../../shared/propertydetails.jsx'
import './viewproperty.css'

// The map is embedded from the address, not from the stored share link.
// Short links (maps.app.goo.gl) can't be turned into an embed in the browser,
// so the stored link is only used for the "Open in Google Maps" button.
function buildMapEmbedUrl(apartment) {
  const query = apartment.address
    ? `${apartment.address}, ${apartment.city}`
    : `${apartment.name}, ${apartment.city}`
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`
}

// Read-only property details popup for employees.
// `apartment` is the list item (shown immediately). The flats and rooms are
// fetched when the popup opens, together with the bookings for the chosen
// dates. `availabilityInfo` is optional and comes from the page's availability
// lookup for the selected dates.
function ViewProperty({ apartment, availabilityInfo, startsOn, endsOn, userGender, onBooked, onClose }) {
  const dialogRef = useRef(null)
  const [details, setDetails] = useState(null)
  const [bookings, setBookings] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [isBookingOpen, setIsBookingOpen] = useState(false)
  const [bookingsRefresh, setBookingsRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchApartment(apartment.id, { signal: controller.signal })
      .then((result) => {
        setDetails(result)
        setLoadError('')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setLoadError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [apartment.id, loadAttempt])

  // Which beds are booked for the chosen dates. If this fails, the room list
  // falls back to showing the capacity as text.
  useEffect(() => {
    if (!startsOn || !endsOn) {
      setBookings(null)
      return undefined
    }

    const controller = new AbortController()
    setBookings(null)

    fetchRoomBookings(apartment.id, startsOn, endsOn, { signal: controller.signal })
      .then((result) => setBookings(result))
      .catch(() => setBookings(null))

    return () => controller.abort()
  }, [apartment.id, startsOn, endsOn, loadAttempt, bookingsRefresh])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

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

  const info = details ?? apartment
  const flats = details?.flats ?? []
  const amenities = info.amenities ?? []
  const roomInstructions = details?.room_instructions?.trim() ?? ''
  const googleMapsLink = info.google_maps_link
  const totalBedrooms = flats.reduce((total, flat) => total + flat.bedrooms, 0)
  const totalBeds = flats.reduce(
    (total, flat) => total + flat.rooms.reduce((sum, room) => sum + room.capacity, 0),
    0,
  )
  const policy = info.gender_policy

  return (
    <dialog
      aria-labelledby="view-property-heading"
      className="view-property-dialog"
      onClick={handleBackdropClick}
      onClose={onClose}
      ref={dialogRef}
    >
      <header className="view-property-header">
        <span className="view-property-icon">
          <Building2 aria-hidden="true" />
        </span>
        <div className="view-property-title">
          <h2 id="view-property-heading">{apartment.name}</h2>
          <p>
            <MapPin aria-hidden="true" />
            <span>
              {apartment.address ? `${apartment.address}, ` : ''}
              {apartment.city}
            </span>
          </p>
        </div>
        {details && !loadError && flats.length > 0 && (
          <button
            aria-expanded={isBookingOpen}
            className="view-property-book"
            onClick={() => setIsBookingOpen(true)}
            type="button"
          >
            <CalendarPlus aria-hidden="true" />
            Book property
          </button>
        )}
        <button
          aria-label="Close property details"
          className="view-property-close"
          onClick={() => dialogRef.current?.close()}
          type="button"
        >
          <X aria-hidden="true" />
        </button>
      </header>

      <div className="view-property-body">
        <div className="view-property-badges">
          {policy && (
            <span className={`view-property-policy view-property-policy-${policy.toLowerCase()}`}>
              {`${policy} accommodation`}
            </span>
          )}
          {availabilityInfo && (
            <span
              className={`view-property-availability${availabilityInfo.is_fully_booked ? ' view-property-availability-full' : ''}`}
            >
              {availabilityInfo.is_fully_booked
                ? 'Fully booked'
                : `${availabilityInfo.available_beds} of ${availabilityInfo.total_beds} beds available`}
              {startsOn && endsOn ? ` · ${startsOn} to ${endsOn}` : ''}
            </span>
          )}
        </div>

        <section aria-labelledby="view-property-location-heading" className="view-property-section">
          <div className="view-property-section-heading">
            <h3 id="view-property-location-heading">Location</h3>
            {googleMapsLink && (
              <a
                className="view-property-map-link"
                href={googleMapsLink}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open in Google Maps
                <ExternalLink aria-hidden="true" />
              </a>
            )}
          </div>
          <div className="view-property-map">
            <iframe
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              sandbox="allow-scripts allow-same-origin allow-popups"
              src={buildMapEmbedUrl(apartment)}
              title={`Map showing ${apartment.name}`}
            />
          </div>
        </section>

        {isLoading ? (
          <div aria-live="polite" className="view-property-state">
            <LoaderCircle aria-hidden="true" className="view-property-spinner" />
            <p>Loading property details…</p>
          </div>
        ) : loadError ? (
          <div className="view-property-state view-property-error" role="alert">
            <CircleAlert aria-hidden="true" />
            <p>{loadError}</p>
            <button
              className="view-property-retry"
              onClick={() => {
                setIsLoading(true)
                setLoadAttempt((attempt) => attempt + 1)
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <div aria-label="Property totals" className="view-property-stats">
              <div>
                <strong>{info.total_flats}</strong>
                <span>{info.total_flats === 1 ? 'Flat' : 'Flats'}</span>
              </div>
              <div>
                <strong>{totalBedrooms}</strong>
                <span>{totalBedrooms === 1 ? 'Bedroom' : 'Bedrooms'}</span>
              </div>
              <div>
                <strong>{totalBeds}</strong>
                <span>{totalBeds === 1 ? 'Bed' : 'Beds'}</span>
              </div>
            </div>

            <PropertyDetails
              bookings={bookings}
              endsOn={endsOn}
              flats={flats}
              startsOn={startsOn}
            />

            {amenities.length > 0 && (
              <section aria-labelledby="view-property-amenities-heading" className="view-property-section">
                <h3 id="view-property-amenities-heading">Amenities and services</h3>
                <ul className="view-property-amenities">
                  {amenities.map((amenity) => <li key={amenity}>{amenity}</li>)}
                </ul>
              </section>
            )}

            {roomInstructions && (
              <section aria-labelledby="view-property-instructions-heading" className="view-property-section">
                <h3 id="view-property-instructions-heading">Room instructions</h3>
                <p className="view-property-instructions">{roomInstructions}</p>
              </section>
            )}
          </>
        )}
      </div>

      {isBookingOpen && (
        <BookPropertyPanel
          apartment={info}
          endsOn={endsOn}
          flats={flats}
          onBooked={() => {
            setBookingsRefresh((count) => count + 1)
            onBooked?.()
          }}
          onClose={() => setIsBookingOpen(false)}
          startsOn={startsOn}
          userGender={userGender}
        />
      )}
    </dialog>
  )
}

export default ViewProperty
