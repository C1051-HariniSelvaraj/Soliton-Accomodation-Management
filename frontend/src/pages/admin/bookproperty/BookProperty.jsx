import { useEffect, useState } from 'react'
import { BedDouble, Building2, CircleAlert, ExternalLink, LoaderCircle, MapPin, Search } from 'lucide-react'
import { fetchApartmentAvailability, fetchApartments } from '../../../api/apartments.js'
import LocationFilter from '../../../components/filters/location-filter/LocationFilter.jsx'
import Sidebar from '../../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../../shared/hooks/useCurrentRole.jsx'
import BookApartmentDialog from './apartmentbooking/BookApartmentDialog/BookApartmentDialog.jsx'
import SummaryCards from '../listings/summary cards/summarycard.jsx'
import { addOneDay, createInitialBookingDates, formatLocalDate } from '../../../shared/utils/bookingDates.js'
import './BookProperty.css'

function BookProperty() {
  const { role, isSidebarOpen } = useCurrentRole()
  const [apartments, setApartments] = useState([])
  const [availabilityResult, setAvailabilityResult] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [selectedCity, setSelectedCity] = useState('')
  const [searchText, setSearchText] = useState('')
  const [selectedApartment, setSelectedApartment] = useState(null)
  const [stayDates, setStayDates] = useState(createInitialBookingDates)
  const { startsOn, endsOn } = stayDates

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

  function handleStartsOnChange(event) {
    const nextStartsOn = event.target.value
    if (!nextStartsOn) {
      return
    }

    setStayDates((currentDates) => ({
      startsOn: nextStartsOn,
      endsOn: currentDates.endsOn <= nextStartsOn
        ? addOneDay(nextStartsOn)
        : currentDates.endsOn,
    }))
  }

  function handleEndsOnChange(event) {
    const nextEndsOn = event.target.value
    if (!nextEndsOn) {
      return
    }

    setStayDates((currentDates) => ({
      ...currentDates,
      endsOn: nextEndsOn <= currentDates.startsOn
        ? addOneDay(currentDates.startsOn)
        : nextEndsOn,
    }))
  }

  const totalFlats = apartments.reduce((total, apartment) => total + apartment.total_flats, 0)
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
  const totalPeopleCapacity = availabilityIsCurrent && !availabilityError
    ? availability.reduce((total, item) => total + item.total_beds, 0)
    : null
  const availablePeople = availabilityIsCurrent && !availabilityError
    ? availability.reduce((total, item) => total + item.available_beds, 0)
    : null
  const minCheckInDate = addOneDay(formatLocalDate(new Date()))

  if (role !== 'admin' && role !== 'superadmin') {
    return null
  }

  return (
    <div className={`book-property-layout ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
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
              <section aria-label="Availability dates" className="book-property-date-range">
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
            availablePeople={availablePeople}
            accommodationCapacity={totalPeopleCapacity}
            isAvailabilityLoading={isLoadingAvailability}
            isLoading={isLoading}
            showAccommodationSummary
            totalFlats={totalFlats}
          />

          <section aria-labelledby="book-property-results-heading" className="book-property-results">
            <div className="book-property-results-heading">
              <div>
                <h2 id="book-property-results-heading">Available properties</h2>
                <p>Fully booked properties are greyed out for the selected dates.</p>
              </div>
              {!isLoading && !loadError && (
                <span className="book-property-count">
                  {isLoadingAvailability ? 'Checking availability…' : `${filteredApartments.length} found`}
                </span>
              )}
            </div>

            {availabilityError && (
              <div className="book-property-availability-error" role="alert">
                <span>Couldn’t check room availability: {availabilityError}</span>
                <button
                  onClick={() => {
                    setAvailabilityAttempt((attempt) => attempt + 1)
                  }}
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
                {filteredApartments.map((apartment) => {
                  const fullyBooked = availabilityByApartmentId.get(apartment.id)?.is_fully_booked
                  return (
                    <article
                      className={`book-property-card-container${fullyBooked ? ' book-property-card-container-full' : ''}`}
                      key={apartment.id}
                    >
                      <button
                        aria-haspopup="dialog"
                        aria-label={`${fullyBooked ? 'Fully booked for selected dates. View bookings at' : 'Choose a bed at'} ${apartment.name}`}
                        className={`book-property-card${fullyBooked ? ' book-property-card-full' : ''}`}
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
                        {fullyBooked && (
                          <span className="book-property-full-status">
                            Fully booked for these dates
                          </span>
                        )}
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
      {selectedApartment && (
        <BookApartmentDialog
          apartment={selectedApartment}
          dates={stayDates}
          onDatesChange={setStayDates}
          onClose={() => setSelectedApartment(null)}
        />
      )}
    </div>
  )
}

export default BookProperty
