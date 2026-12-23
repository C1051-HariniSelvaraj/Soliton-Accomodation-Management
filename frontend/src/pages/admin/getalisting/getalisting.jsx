import { useEffect, useRef, useState } from 'react'
import {
  BedDouble,
  Building2,
  CalendarPlus,
  CircleAlert,
  LoaderCircle,
  MapPin,
  Pencil,
  UsersRound,
  X,
} from 'lucide-react'
import { fetchApartment } from '../../../api/apartments.js'
import ApartmentBookingPanel from './ApartmentBookingPanel.jsx'
import DeleteProperty from './DeleteProperty.jsx'
import './getalisting.css'

function GetAListing({ apartmentId, onClose, onDeleted, onEdit }) {
  const dialogRef = useRef(null)
  const [apartment, setApartment] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [isBookingOpen, setIsBookingOpen] = useState(false)
  const flats = apartment?.flats ?? []
  const amenities = apartment?.amenities ?? []
  const roomInstructions = apartment?.room_instructions?.trim() ?? ''
  const totalBedrooms = flats.reduce((total, flat) => total + flat.bedrooms, 0)
  const totalCapacity = flats.reduce(
    (total, flat) => total + flat.rooms.reduce((roomTotal, room) => roomTotal + room.capacity, 0),
    0,
  )

  useEffect(() => {
    const controller = new AbortController()

    fetchApartment(apartmentId, { signal: controller.signal })
      .then((result) => {
        setApartment(result)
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
  }, [apartmentId, loadAttempt])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [])

  return (
    <dialog
      aria-labelledby="property-details-heading"
      className={`property-details-dialog${isBookingOpen ? ' property-details-dialog-booking' : ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect()
          const clickedOutside = event.clientX < bounds.left
            || event.clientX > bounds.right
            || event.clientY < bounds.top
            || event.clientY > bounds.bottom

          if (clickedOutside) {
            event.currentTarget.close()
          }
        }
      }}
      onClose={onClose}
      ref={dialogRef}
    >
      <div className="property-details-heading">
        <span className="property-details-icon">
          <Building2 aria-hidden="true" />
        </span>
        <div className="property-details-heading-copy">
          <h2 id="property-details-heading">{apartment?.name || 'Loading apartment…'}</h2>
        </div>
        {apartment && !isLoading && !loadError && (
          <div aria-label="Apartment actions" className="property-action-buttons property-heading-actions">
            <button
              aria-expanded={isBookingOpen}
              className="property-action-button property-book-now"
              onClick={() => setIsBookingOpen((isOpen) => !isOpen)}
              type="button"
            >
              <CalendarPlus aria-hidden="true" />
              {isBookingOpen ? 'Booking open' : 'Book now'}
            </button>
            <button
              aria-label="Edit apartment"
              className="property-action-button"
              onClick={() => onEdit(apartment)}
              title="Edit apartment"
              type="button"
            >
              <Pencil aria-hidden="true" />
            </button>
            <DeleteProperty
              apartmentId={apartment.id}
              apartmentName={apartment.name}
              onDeleted={onDeleted}
            />
          </div>
        )}
        <button
          aria-label="Close apartment details"
          className="property-details-close"
          onClick={() => dialogRef.current?.close()}
          type="button"
        >
          <X aria-hidden="true" />
        </button>
      </div>

      {isLoading ? (
        <div aria-live="polite" className="property-details-state">
          <LoaderCircle aria-hidden="true" className="property-details-spinner" />
          <p>Loading apartment details…</p>
        </div>
      ) : loadError ? (
        <div className="property-details-state property-details-error" role="alert">
          <CircleAlert aria-hidden="true" />
          <p>{loadError}</p>
          <button
            className="text-button"
            onClick={() => {
              setIsLoading(true)
              setLoadAttempt((attempt) => attempt + 1)
            }}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : apartment ? (
        <div className={`property-details-body${isBookingOpen ? ' property-details-body-booking' : ''}`}>
          <div className="property-details-content">
          <div className="property-details-summary">
            <p>
              <MapPin aria-hidden="true" />
              <span>
                {apartment.address ? `${apartment.address}, ` : ''}
                {apartment.city}
              </span>
            </p>
            <span className={`property-gender-policy property-gender-policy-${apartment.gender_policy.toLowerCase()}`}>
              {`${apartment.gender_policy} accommodation`}
            </span>
            {apartment.google_maps_link && (
              <a
                className="property-map-link"
                href={apartment.google_maps_link}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open in Google Maps
              </a>
            )}
          </div>

          <div aria-label="Apartment totals" className="property-capacity-grid">
            <div>
              <strong>{apartment.total_flats}</strong>
              <span>{apartment.total_flats === 1 ? 'Flat' : 'Flats'}</span>
            </div>
            <div>
              <strong>{totalBedrooms}</strong>
              <span>{totalBedrooms === 1 ? 'Bedroom' : 'Bedrooms'}</span>
            </div>
            <div>
              <strong>{totalCapacity}</strong>
              <span>{totalCapacity === 1 ? 'Bed' : 'Beds'}</span>
            </div>
          </div>

          <section aria-labelledby="property-flats-heading" className="property-flats-section">
            <div className="property-flats-heading">
              <h3 id="property-flats-heading">Flats and bedrooms</h3>
              <span>{flats.length} flat{flats.length === 1 ? '' : 's'} detailed</span>
            </div>

            {flats.length === 0 ? (
              <p className="property-flats-empty">No flat or bedroom details are available for this apartment.</p>
            ) : (
              <div className="property-flat-list">
                {flats.map((flat) => {
                  const flatCapacity = flat.rooms.reduce(
                    (capacity, room) => capacity + room.capacity,
                    0,
                  )

                  return (
                    <article className="property-flat-card" key={flat.id}>
                      <div className="property-flat-card-heading">
                        <div className="property-flat-title">
                          <h4>{flat.flat_number}</h4>
                          <span className="property-flat-type">{flat.flat_type}</span>
                        </div>
                        <div className="property-flat-stats">
                          <span className="bedroom-count">
                            <BedDouble aria-hidden="true" />
                            {flat.bedrooms} bedroom{flat.bedrooms === 1 ? '' : 's'}
                          </span>
                          <span className="property-flat-bed-count">
                            <UsersRound aria-hidden="true" />
                            {flatCapacity} bed{flatCapacity === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>

                      {flat.rooms.length > 0 ? (
                        <ul className="property-room-list">
                          {flat.rooms.map((room) => (
                            <li key={room.id}>
                              <span className="property-room-name">
                                <BedDouble aria-hidden="true" />
                                {room.room_label}
                              </span>
                              <span className="property-room-capacity">
                                <UsersRound aria-hidden="true" />
                                {room.capacity} {room.capacity === 1 ? 'person' : 'people'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="property-flats-empty">No bedroom details for this flat.</p>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          {amenities.length > 0 && (
            <section aria-labelledby="property-amenities-heading" className="property-amenities">
              <h3 id="property-amenities-heading">Amenities and services</h3>
              <ul className="property-amenity-tags">
                {amenities.map((amenity) => <li key={amenity}>{amenity}</li>)}
              </ul>
            </section>
          )}

          {roomInstructions && (
            <section aria-labelledby="room-instructions-heading" className="property-instructions">
              <h3 id="room-instructions-heading">Room instructions</h3>
              <p>{roomInstructions}</p>
            </section>
          )}

          </div>
          {isBookingOpen && (
            <ApartmentBookingPanel
              apartment={apartment}
              onClose={() => setIsBookingOpen(false)}
            />
          )}
        </div>
      ) : null}
    </dialog>
  )
}

export default GetAListing
