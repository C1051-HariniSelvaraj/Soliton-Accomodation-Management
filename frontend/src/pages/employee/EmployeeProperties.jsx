import { useEffect, useState } from 'react'
import {
  BedDouble,
  Building2,
  CircleAlert,
  ExternalLink,
  LoaderCircle,
  MapPin,
  Search,
} from 'lucide-react'
import {
  fetchApartmentAvailability,
  fetchApartments,
  fetchCurrentUser,
} from '../../api/apartments.js'
import LocationFilter from '../../components/filters/location-filter/LocationFilter.jsx'
import Sidebar from '../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../shared/hooks/useCurrentRole.jsx'
import { createInitialBookingDates } from '../../shared/utils/bookingDates.js'
import './EmployeeProperties.css'
import '../../shared/accommodationBrowse.css'
import ViewProperty from './viewaproperty/viewproperty.jsx'
import DateRangeFilter from '../../components/filters/date-range-picker/daterangefilter.jsx'


function EmployeeProperties() {
  const { role, isSidebarOpen } = useCurrentRole()
  const [apartments, setApartments] = useState([])
  const [availabilityResult, setAvailabilityResult] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [currentUser, setCurrentUser] = useState(null)
  const [currentUserError, setCurrentUserError] = useState('')
  const [currentUserAttempt, setCurrentUserAttempt] = useState(0)
  const [selectedCity, setSelectedCity] = useState('')
  const [searchText, setSearchText] = useState('')
  const [stayDates, setStayDates] = useState(createInitialBookingDates)
  const [selectedApartment, setSelectedApartment] = useState(null)
  const { startsOn, endsOn } = stayDates

  useEffect(() => {
    const controller = new AbortController()

    fetchCurrentUser({ signal: controller.signal })
      .then((user) => {
        setCurrentUser(user)
        setCurrentUserError('')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setCurrentUser(null)
          setCurrentUserError(error.message)
        }
      })

    return () => controller.abort()
  }, [currentUserAttempt])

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
    const request = { startsOn, endsOn, attempt: availabilityAttempt }

    fetchApartmentAvailability(startsOn, endsOn, { signal: controller.signal })
      .then((results) => {
        setAvailabilityResult({ ...request, results, error: '' })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setAvailabilityResult({ ...request, results: [], error: error.message })
        }
      })

    return () => controller.abort()
  }, [startsOn, endsOn, availabilityAttempt])


  const cities = [...new Set(apartments.map((apartment) => apartment.city))]
    .sort((firstCity, secondCity) => firstCity.localeCompare(secondCity))
  const normalizedSearch = searchText.trim().toLowerCase()
  const filteredApartments = apartments.filter((apartment) => (
    (!selectedCity || apartment.city === selectedCity)
    && apartment.name.toLowerCase().includes(normalizedSearch)
  ))
  const availabilityIsCurrent = availabilityResult?.startsOn === startsOn
    && availabilityResult?.endsOn === endsOn
    && availabilityResult?.attempt === availabilityAttempt
  const availability = availabilityIsCurrent ? availabilityResult.results : []
  const availabilityError = availabilityIsCurrent ? availabilityResult.error : ''
  const isLoadingAvailability = !availabilityIsCurrent
  const availabilityByApartmentId = new Map(
    availability.map((item) => [item.apartment_id, item]),
  )

  if (role !== 'employee' && role !== 'superadmin') {
    return null
  }

  return (
    <div className={`book-property-layout employee-properties-layout ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <Sidebar />
      <main className="book-property-main" id="main-content">
        <div className="book-property-content">
          <div className="book-property-header-row">
            <header className="book-property-heading">
              <p className="eyebrow">EMPLOYEE ACCOMMODATION</p>
              <h1>Find a property</h1>
              <p className="page-description">
                Browse properties posted by your administrator and check availability for your stay.
              </p>
            </header>

            <section aria-label="Filter properties" className="book-property-filters">
              <LocationFilter
                cities={cities}
                id="employee-property-location"
                onChange={setSelectedCity}
                selectedCity={selectedCity}
              />
              <DateRangeFilter
                endsOn={endsOn}
                idPrefix="employee-property"
                onChange={setStayDates}
                startsOn={startsOn}
              />
              <label className="book-property-search" htmlFor="employee-property-search">
                <span>Search property name</span>
                <span className="book-property-search-input">
                  <Search aria-hidden="true" />
                  <input
                    autoComplete="off"
                    id="employee-property-search"
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search by property name"
                    type="search"
                    value={searchText}
                  />
                </span>
              </label>
            </section>
            {currentUserError && (
              <div className="book-property-availability-error" role="alert">
                <span>Your profile could not be loaded: {currentUserError}</span>
                <button
                  onClick={() => setCurrentUserAttempt((attempt) => attempt + 1)}
                  type="button"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          <section aria-labelledby="employee-properties-heading" className="book-property-results">
            <div className="book-property-results-heading">
              <div>
                <h2 id="employee-properties-heading">Properties</h2>
                <p>Fully booked properties remain visible and are marked for your selected dates.</p>
              </div>
              {!isLoading && !loadError && (
                <span className="book-property-count">
                  {filteredApartments.length} {filteredApartments.length === 1 ? 'property' : 'properties'}
                </span>
              )}
            </div>

            {availabilityError && (
              <div className="book-property-availability-error" role="alert">
                <span>Couldn’t check availability: {availabilityError}</span>
                <button
                  onClick={() => setAvailabilityAttempt((attempt) => attempt + 1)}
                  type="button"
                >
                  Retry
                </button>
              </div>
            )}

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
                <p>Properties will appear here once they have been posted by an administrator.</p>
              </div>
            ) : filteredApartments.length === 0 ? (
              <div className="book-property-state">
                <Search aria-hidden="true" />
                <strong>No matching properties</strong>
                <p>Try changing the location or property name.</p>
              </div>
            ) : (
              <div className="book-property-grid employee-property-grid">
                {filteredApartments.map((apartment) => {
                  const availabilityInfo = availabilityByApartmentId.get(apartment.id)
                  const fullyBooked = availabilityInfo?.is_fully_booked
                  const availabilityLabel = isLoadingAvailability
                    ? 'Checking availability…'
                    : availabilityError
                      ? 'Availability unavailable'
                      : availabilityInfo
                        ? `${availabilityInfo.available_beds} of ${availabilityInfo.total_beds} beds available`
                        : 'No availability data for these dates'

                  return (
                    <article
                      className={`book-property-card-container${fullyBooked ? ' book-property-card-container-full' : ''}`}
                      key={apartment.id}
                    >
                      <button aria-haspopup="dialog" aria-label={`View details for ${apartment.name}`}
                        className={`book-property-card${fullyBooked ? ' book-property-card-full' : ''}`}
                        onClick={() => setSelectedApartment(apartment)} type="button"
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
                        <span className={`employee-property-gender employee-property-gender-${apartment.gender_policy.toLowerCase()}`}>
                          {`${apartment.gender_policy} accommodation`}
                        </span>
                        <span className={`employee-property-availability${fullyBooked ? ' employee-property-availability-full' : ''}`}>
                          {availabilityLabel}
                        </span>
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
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </main>
      {selectedApartment && ( <ViewProperty
      apartment={selectedApartment}
      availabilityInfo={availabilityByApartmentId.get(selectedApartment.id)}
      endsOn={endsOn}
      onClose={() => setSelectedApartment(null)}
      startsOn={startsOn}
      userGender={currentUser?.gender}
      />
      )}
    </div>
  )
}

export default EmployeeProperties
