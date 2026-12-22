import { useEffect, useState } from 'react'
import { BedDouble, Building2, CircleAlert, LoaderCircle, MapPin, Search } from 'lucide-react'
import { fetchApartmentAvailability, fetchApartments } from '../../../api/apartments.js'
import LocationFilter from '../../../components/filters/location-filter/LocationFilter.jsx'
import Sidebar from '../../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../../shared/hooks/useCurrentRole.jsx'
import {
  addOneDay,
  createInitialBookingDates,
} from '../../../shared/utils/bookingDates.js'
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
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [availability, setAvailability] = useState({
    startsOn: '',
    endsOn: '',
    results: [],
    error: '',
  })
  const [stayDates, setStayDates] = useState(createInitialBookingDates)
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

  useEffect(() => {
    const controller = new AbortController()
    const { startsOn, endsOn } = stayDates

    fetchApartmentAvailability(startsOn, endsOn, { signal: controller.signal })
      .then((results) => {
        setAvailability({ startsOn, endsOn, results, error: '' })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setAvailability({ startsOn, endsOn, results: [], error: error.message })
        }
      })

    return () => controller.abort()
  }, [availabilityAttempt, stayDates])

  function handleApartmentCreated(apartment) {
    setApartments((currentApartments) => [
      apartment,
      ...currentApartments.filter((item) => item.id !== apartment.id),
    ])
    setAvailabilityAttempt((attempt) => attempt + 1)
    setLoadError('')
    setSuccessMessage(`${apartment.name} has been added to your apartments.`)
  }

  function handleApartmentUpdated(apartment) {
    setApartments((currentApartments) =>
      currentApartments.map((item) => item.id === apartment.id ? apartment : item),
    )
    setAvailabilityAttempt((attempt) => attempt + 1)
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
    setAvailabilityAttempt((attempt) => attempt + 1)
    setSelectedPropertyId(null)
    setSuccessMessage(`${deletedApartment?.name || 'Apartment'} has been deleted.`)
  }

  const totalFlats = apartments.reduce((total, apartment) => total + apartment.total_flats, 0)
  const availabilityIsCurrent = (
    availability.startsOn === stayDates.startsOn
    && availability.endsOn === stayDates.endsOn
  )
  const availabilityByApartment = availabilityIsCurrent
    && !availability.error
    && !isLoading
    && !loadError
    ? new Map(availability.results.map((result) => [result.apartment_id, result]))
    : null
  const genderCounts = { Male: 0, Female: 0 }
  const genderAvailability = { Male: 0, Female: 0 }
  if (availabilityByApartment) {
    for (const apartment of apartments) {
      const result = availabilityByApartment.get(apartment.id)
      const gender = apartment.gender_policy
      if (result && (gender === 'Male' || gender === 'Female')) {
        genderCounts[gender] += result.total_beds
        genderAvailability[gender] += result.available_beds
      }
    }
  }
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
              <p className="eyebrow">APARTMENT MANAGEMENT</p>
              <h1>Apartments</h1>
              <p className="page-description">
                Add and manage the apartments your employees can call home.
              </p>
            </div>
            <div className="page-heading-actions">
              <LocationFilter
                cities={cities}
                onChange={setSelectedCity}
                selectedCity={selectedCity}
              />
              <div className="apartment-date-range">
                <label htmlFor="apartments-start-date">Check in</label>
                <input
                  id="apartments-start-date"
                  onChange={(event) => {
                    const startsOn = event.target.value
                    if (!startsOn) {
                      return
                    }
                    setStayDates((currentDates) => ({
                      startsOn,
                      endsOn: currentDates.endsOn <= startsOn
                        ? addOneDay(startsOn)
                        : currentDates.endsOn,
                    }))
                  }}
                  type="date"
                  value={stayDates.startsOn}
                />
                <label htmlFor="apartments-end-date">Check out</label>
                <input
                  id="apartments-end-date"
                  min={addOneDay(stayDates.startsOn)}
                  onChange={(event) => {
                    if (event.target.value) {
                      setStayDates((currentDates) => ({
                        ...currentDates,
                        endsOn: event.target.value,
                      }))
                    }
                  }}
                  type="date"
                  value={stayDates.endsOn}
                />
              </div>
              <label className="property-name-search" htmlFor="apartment-name-search">
                <span>Search apartment name</span>
                <span className="property-name-search-input">
                  <Search aria-hidden="true" />
                  <input
                    autoComplete="off"
                    id="apartment-name-search"
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search by apartment name"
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
            capacityByGender={availabilityIsCurrent && !availability.error && !isLoading && !loadError
              ? genderCounts
              : null}
            availableByGender={availabilityIsCurrent && !availability.error && !isLoading && !loadError
              ? genderAvailability
              : null}
            genderSummaryLoading={!availabilityIsCurrent || isLoading}
            isLoading={isLoading}
            showGenderSummary
            totalFlats={totalFlats}
          />
          {availabilityIsCurrent && availability.error && (
            <div className="availability-error" role="alert">
              <span>Unable to load availability: {availability.error}</span>
              <button
                className="text-button"
                onClick={() => setAvailabilityAttempt((attempt) => attempt + 1)}
                type="button"
              >
                Try again
              </button>
            </div>
          )}

          <div className="workspace-grid">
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
              </div>

              {loadError ? (
                <div className="list-state list-error" role="alert">
                  <span className="state-symbol">
                    <CircleAlert aria-hidden="true" />
                  </span>
                  <strong>Couldn’t load apartments</strong>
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
                    {normalizedSearch
                      ? `No apartments match “${searchText.trim()}”`
                      : `No apartments in ${selectedCity}`}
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
                            <div className="property-card-bed-count">
                              <BedDouble aria-hidden="true" />
                              <span>
                                <strong>{bedCounts ? `${bedCounts.booked_beds} of ${bedCounts.total_beds}` : '— of —'}</strong>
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
