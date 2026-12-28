import { BedDouble, Building2, CircleAlert, LoaderCircle, MapPin } from 'lucide-react'
import './ApartmentListPanel.css'
import { Link } from 'react-router-dom'
import '../livestays/livestays.css'

// The "Your apartments" panel: heading with count, then one of
// error / loading / empty / no-match / the list of apartment cards.
function ApartmentListPanel({
  apartments,
  filteredApartments,
  isLoading,
  loadError,
  searchText,
  selectedCity,
  availabilityByApartment,
  onSelectApartment,
  onRetry,
  onClearFilters,
}) {
  const trimmedSearch = searchText.trim()
  const hasActiveFilters = Boolean(selectedCity || trimmedSearch)

  return (
    <section className="panel listings-panel" id="property-list" aria-labelledby="listings-heading">
      <div className="listings-heading">
        <div>
          <h2 id="listings-heading">Your apartments</h2>
          <p>Bed occupancy reflects your selected check-in and check-out dates.</p>
        </div>
        {!isLoading && (
          <span className="count-badge">
            {hasActiveFilters
              ? `${filteredApartments.length} shown`
              : `${apartments.length} listed`}
          </span>
        )}
        <Link className="live-stays-button" to="/live-stays">Live stays</Link> //changes the browser url
      </div>

      {loadError ? (
        <div className="list-state list-error" role="alert">
          <span className="state-symbol">
            <CircleAlert aria-hidden="true" />
          </span>
          <strong>Couldn’t load apartments</strong>
          <p>{loadError}</p>
          <button className="text-button" onClick={onRetry} type="button">
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div className="list-state" aria-live="polite">
          <LoaderCircle aria-hidden="true" className="loading-spinner" />
          <p>Loading apartments…</p>
        </div>
      ) : apartments.length === 0 ? (
        <div className="list-state">
          <span className="empty-building">
            <Building2 aria-hidden="true" />
          </span>
          <strong>No apartments yet</strong>
          <p>Your new apartment will appear here after you add it.</p>
        </div>
      ) : filteredApartments.length === 0 ? (
        <div className="list-state">
          <span className="empty-building">
            <MapPin aria-hidden="true" />
          </span>
          <strong>
            {trimmedSearch
              ? `No apartments match “${trimmedSearch}”`
              : `No apartments in ${selectedCity}`}
          </strong>
          <p>Change your search or location, or clear both filters.</p>
          <button className="text-button" onClick={onClearFilters} type="button">
            Show all apartments
          </button>
        </div>
      ) : (
        <ul className="property-list">
          {filteredApartments.map((apartment) => {
            const bedCounts = availabilityByApartment?.get(apartment.id)

            return (
              <li className="property-list-item" key={apartment.id}>
                <button
                  aria-haspopup="dialog"
                  aria-label={`View ${apartment.name} details`}
                  className="property-card"
                  onClick={() => onSelectApartment(apartment.id)}
                  type="button"
                >
                  <div className="property-card-icon">
                    <Building2 aria-hidden="true" />
                  </div>
                  <div className="property-card-content">
                    <div className="property-card-title">
                      <h3>{apartment.name}</h3>
                      <span className="property-status"><span /> Active</span>
                    </div>
                    <p className="property-address">
                      <MapPin aria-hidden="true" />
                      <span>
                        {apartment.address ? `${apartment.address}, ` : ''}
                        {apartment.city}
                      </span>
                    </p>
                    <div className="property-card-meta">
                      <span><strong>{apartment.total_flats}</strong> flats</span>
                      <span className="meta-divider" />
                      <span>Added {new Date(apartment.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="property-card-bed-count">
                      <BedDouble aria-hidden="true" />
                      <span>
                        <strong>
                          {bedCounts
                            ? `${bedCounts.booked_beds} of ${bedCounts.total_beds}`
                            : '— of —'}
                        </strong>
                        {' '}beds filled
                      </span>
                    </div>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default ApartmentListPanel
