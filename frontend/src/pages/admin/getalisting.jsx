import { useEffect, useRef, useState } from 'react'
import { Building2, CalendarDays, CircleAlert, LoaderCircle, MapPin, X } from 'lucide-react'
import { fetchApartment } from '../../api/apartments.js'
import './getalisting.css'

function GetAListing({ apartmentId, onClose }) {
  const dialogRef = useRef(null)
  const [apartment, setApartment] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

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
      className="property-details-dialog"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close()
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
          <h2 id="property-details-heading">Property details</h2>
          <p>Information about this property.</p>
        </div>
        <button
          aria-label="Close property details"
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
          <p>Loading property details…</p>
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
        <>
          <div className="property-details-summary">
            <h3>{apartment.name}</h3>
            <p>
              <MapPin aria-hidden="true" />
              <span>{apartment.address}, {apartment.city}</span>
            </p>
          </div>

          <dl className="property-details-grid">
            <div className="property-details-item">
              <dt>Total flats</dt>
              <dd>{apartment.total_flats}</dd>
            </div>
            <div className="property-details-item">
              <dt>City</dt>
              <dd>{apartment.city}</dd>
            </div>
            <div className="property-details-item">
              <dt>Created</dt>
              <dd>
                <CalendarDays aria-hidden="true" />
                {new Date(apartment.created_at).toLocaleDateString()}
              </dd>
            </div>
            <div className="property-details-item">
              <dt>Last updated</dt>
              <dd>
                <CalendarDays aria-hidden="true" />
                {new Date(apartment.updated_at).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </>
      ) : null}
    </dialog>
  )
}

export default GetAListing
