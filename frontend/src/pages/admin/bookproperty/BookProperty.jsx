import { useEffect, useState } from 'react'
import { BedDouble, Building2, CircleAlert, ExternalLink, LoaderCircle, MapPin, Search } from 'lucide-react'
import { fetchApartments } from '../../../api/apartments.js'
import LocationFilter from '../../../components/location-filter/LocationFilter.jsx'
import Sidebar from '../../../components/sidebar/Sidebar.jsx'
import BookApartmentDialog from './BookApartmentDialog.jsx'
import SummaryCards from '../listings/summary cards/summarycard.jsx'
import './BookProperty.css'

function BookProperty() {
  const [apartments, setApartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [selectedCity, setSelectedCity] = useState('')
  const [searchText, setSearchText] = useState('')
  const [selectedApartment, setSelectedApartment] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    fetchApartments({ signal: controller.signal })
      .then((results) => {
        setApartments(results)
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
  }, [loadAttempt])

  const totalFlats = apartments.reduce((total, apartment) => total + apartment.total_flats, 0)
  const cities = [...new Set(apartments.map((apartment) => apartment.city))]
    .sort((firstCity, secondCity) => firstCity.localeCompare(secondCity))
  const normalizedSearch = searchText.trim().toLowerCase()
  const filteredApartments = apartments.filter((apartment) => (
    (!selectedCity || apartment.city === selectedCity)
    && apartment.name.toLowerCase().includes(normalizedSearch)
  ))

  return (
    <div className="book-property-layout">
      <Sidebar activePage="book-property" />
      <main className="book-property-main" id="main-content">
        <div className="book-property-content">
          <div className="book-property-header-row">
            <header className="book-property-heading">
              <p className="eyebrow">ACCOMMODATION</p>
              <h1>Book a property</h1>
              <p className="page-description">
                Browse properties and find accommodation in your preferred location.
              </p>
            </header>

            <section aria-label="Search properties" className="book-property-filters">
              <LocationFilter
                cities={cities}
                id="book-property-location"
                onChange={setSelectedCity}
                selectedCity={selectedCity}
              />
              <label className="book-property-search" htmlFor="apartment-search">
                <span>Search apartment name</span>
                <span className="book-property-search-input">
                  <Search aria-hidden="true" />
                  <input
                    autoComplete="off"
                    id="apartment-search"
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search by property name"
                    type="search"
                    value={searchText}
                  />
                </span>
              </label>
            </section>
          </div>

          <SummaryCards
            apartmentCount={apartments.length}
            cityCount={cities.length}
            isLoading={isLoading}
            totalFlats={totalFlats}
          />

          <section aria-labelledby="book-property-results-heading" className="book-property-results">
            <div className="book-property-results-heading">
              <div>
                <h2 id="book-property-results-heading">Available properties</h2>
                <p>Browse properties currently in the accommodation portfolio.</p>
              </div>
              {!isLoading && !loadError && (
                <span className="book-property-count">
                  {filteredApartments.length} found
                </span>
              )}
            </div>

            {loadError ? (
              <div className="book-property-state book-property-error" role="alert">
                <CircleAlert aria-hidden="true" />
                <strong>Couldn’t load properties</strong>
                <p>{loadError}</p>
                <button
                  className="book-property-retry"
                  onClick={() => {
                    setIsLoading(true)
                    setLoadAttempt((attempt) => attempt + 1)
                  }}
                  type="button"
                >
                  Try again
                </button>
              </div>
            ) : isLoading ? (
              <div aria-live="polite" className="book-property-state">
                <LoaderCircle aria-hidden="true" className="book-property-spinner" />
                <p>Loading properties…</p>
              </div>
            ) : apartments.length === 0 ? (
              <div className="book-property-state">
                <Building2 aria-hidden="true" />
                <strong>No properties available</strong>
                <p>Properties will appear here once they have been added.</p>
              </div>
            ) : filteredApartments.length === 0 ? (
              <div className="book-property-state">
                <Search aria-hidden="true" />
                <strong>No matching properties</strong>
                <p>Try changing the location or search term.</p>
              </div>
            ) : (
              <div className="book-property-grid">
                {filteredApartments.map((apartment) => (
                  <article className="book-property-card-container" key={apartment.id}>
                    <button
                      aria-haspopup="dialog"
                      aria-label={`Choose a bed at ${apartment.name}`}
                      className="book-property-card"
                      onClick={() => setSelectedApartment(apartment)}
                      type="button"
                    >
                      <div className="book-property-card-heading">
                        <span className="book-property-card-icon">
                          <Building2 aria-hidden="true" />
                        </span>
                        <div>
                          <h3>{apartment.name}</h3>
                          <p>
                            <MapPin aria-hidden="true" />
                            {apartment.address ? `${apartment.address}, ` : ''}{apartment.city}
                          </p>
                        </div>
                      </div>
                      <div className="book-property-card-flats">
                        <BedDouble aria-hidden="true" />
                        <span>{apartment.total_flats} flats</span>
                      </div>
                      {apartment.amenities?.length > 0 && (
                        <ul aria-label="Amenities" className="book-property-amenities">
                          {apartment.amenities.map((amenity) => (
                            <li key={amenity}>{amenity}</li>
                          ))}
                        </ul>
                      )}
                    </button>
                    {apartment.google_maps_link && (
                      <a
                        className="book-property-map-link"
                        href={apartment.google_maps_link}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        Open in Google Maps
                        <ExternalLink aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      {selectedApartment && (
        <BookApartmentDialog
          apartment={selectedApartment}
          onClose={() => setSelectedApartment(null)}
        />
      )}
    </div>
  )
}

export default BookProperty
