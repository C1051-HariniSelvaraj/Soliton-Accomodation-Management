import { useEffect, useState } from 'react'
import { Building2, CircleAlert, LoaderCircle, MapPin, Search } from 'lucide-react'
import { fetchApartments } from '../../../api/apartments.js'
import LocationFilter from '../../../components/filters/location-filter/LocationFilter.jsx'
import Sidebar from '../../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../../shared/hooks/useCurrentRole.jsx'
import CreateListing from '../createalisting/createlisting.jsx'
import GetAListing from '../getalisting/getalisting.jsx'
import SummaryCards from './summary cards/summarycard.jsx'
import './listings.css'

function Listings() {
  const { role, isSidebarOpen } = useCurrentRole()
  const [apartments, setApartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [selectedPropertyId, setSelectedPropertyId] = useState(null)
  const [apartmentToEdit, setApartmentToEdit] = useState(null)
  const [selectedCity, setSelectedCity] = useState('')
  const [searchText, setSearchText] = useState('')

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

  function handleApartmentCreated(apartment) {
    setApartments((currentApartments) => [
      apartment,
      ...currentApartments.filter((item) => item.id !== apartment.id),
    ])
    setLoadError('')
    setSuccessMessage(`${apartment.name} has been added to your properties.`)
  }

  function handleApartmentUpdated(apartment) {
    setApartments((currentApartments) =>
      currentApartments.map((item) => item.id === apartment.id ? apartment : item),
    )
    setApartmentToEdit(null)
    setSuccessMessage(`${apartment.name} has been updated.`)
  }

  function handleApartmentEditRequested(apartment) {
    setSelectedPropertyId(null)
    setApartmentToEdit(apartment)
  }

  function handleApartmentDeleted(apartmentId) {
    const deletedApartment = apartments.find((apartment) => apartment.id === apartmentId)
    setApartments((currentApartments) =>
      currentApartments.filter((apartment) => apartment.id !== apartmentId),
    )
    setSelectedPropertyId(null)
    setSuccessMessage(`${deletedApartment?.name || 'Property'} has been deleted.`)
  }

  const totalFlats = apartments.reduce((total, apartment) => total + apartment.total_flats, 0)
  const cities = [...new Set(apartments.map((apartment) => apartment.city))]
    .sort((firstCity, secondCity) => firstCity.localeCompare(secondCity))
  const normalizedSearch = searchText.trim().toLowerCase()
  const filteredApartments = apartments.filter((apartment) => (
    (!selectedCity || apartment.city === selectedCity)
    && apartment.name.toLowerCase().includes(normalizedSearch)
  ))
  const hasActiveFilters = Boolean(selectedCity || normalizedSearch)

  if (role !== 'admin' && role !== 'superadmin') {
    return null
  }

  return (
    <div className={`admin-layout ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <Sidebar />

      <main className="main-content" id="main-content">
        <div className="page-content">
          <section className="page-heading">
            <div className="page-heading-copy">
              <p className="eyebrow">PROPERTY MANAGEMENT</p>
              <h1>Properties</h1>
              <p className="page-description">
                Add and manage the places your employees can call home.
              </p>
            </div>
            <div className="page-heading-actions">
              <LocationFilter
                cities={cities}
                onChange={setSelectedCity}
                selectedCity={selectedCity}
              />
              <label className="property-name-search" htmlFor="property-name-search">
                <span>Search property name</span>
                <span className="property-name-search-input">
                  <Search aria-hidden="true" />
                  <input
                    autoComplete="off"
                    id="property-name-search"
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search by property name"
                    type="search"
                    value={searchText}
                  />
                </span>
              </label>
              <CreateListing
                key={apartmentToEdit?.id || 'new-property'}
                apartmentToEdit={apartmentToEdit}
                onCreated={handleApartmentCreated}
                onEditClose={() => setApartmentToEdit(null)}
                onUpdated={handleApartmentUpdated}
              />
            </div>
          </section>

          {successMessage && <p className="page-success" role="status">{successMessage}</p>}

          <SummaryCards
            apartmentCount={apartments.length}
            isLoading={isLoading}
            totalFlats={totalFlats}
          />

          <div className="workspace-grid">
            <section className="panel listings-panel" id="property-list" aria-labelledby="listings-heading">
              <div className="listings-heading">
                <div>
                  <h2 id="listings-heading">Your properties</h2>
                  <p>Properties available in your accommodation portfolio.</p>
                </div>
                {!isLoading && (
                  <span className="count-badge">
                    {hasActiveFilters
                      ? `${filteredApartments.length} shown`
                      : `${apartments.length} listed`}
                  </span>
                )}
              </div>

              {loadError ? (
                <div className="list-state list-error" role="alert">
                  <span className="state-symbol">
                    <CircleAlert aria-hidden="true" />
                  </span>
                  <strong>Couldn’t load properties</strong>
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
              ) : isLoading ? (
                <div className="list-state" aria-live="polite">
                  <LoaderCircle aria-hidden="true" className="loading-spinner" />
                  <p>Loading properties…</p>
                </div>
              ) : apartments.length === 0 ? (
                <div className="list-state">
                  <span className="empty-building">
                    <Building2 aria-hidden="true" />
                  </span>
                  <strong>No properties yet</strong>
                  <p>Your new property will appear here after you add it.</p>
                </div>
              ) : filteredApartments.length === 0 ? (
                <div className="list-state">
                  <span className="empty-building">
                    <MapPin aria-hidden="true" />
                  </span>
                  <strong>
                    {normalizedSearch
                      ? `No properties match “${searchText.trim()}”`
                      : `No properties in ${selectedCity}`}
                  </strong>
                  <p>Change your search or location, or clear both filters.</p>
                  <button
                    className="text-button"
                    onClick={() => {
                      setSelectedCity('')
                      setSearchText('')
                    }}
                    type="button"
                  >
                    Show all properties
                  </button>
                </div>
              ) : (
                <ul className="property-list">
                  {filteredApartments.map((apartment) => (
                    <li className="property-list-item" key={apartment.id}>
                      <button
                        aria-haspopup="dialog"
                        aria-label={`View ${apartment.name} details`}
                        className="property-card"
                        onClick={() => setSelectedPropertyId(apartment.id)}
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
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

        </div>
      </main>
      {selectedPropertyId && (
        <GetAListing
          apartmentId={selectedPropertyId}
          onClose={() => setSelectedPropertyId(null)}
          onDeleted={handleApartmentDeleted}
          onEdit={handleApartmentEditRequested}
        />
      )}
    </div>
  )
}

export default Listings
