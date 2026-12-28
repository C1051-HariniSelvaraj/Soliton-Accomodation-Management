import { useEffect, useState } from 'react'
import { fetchApartmentAvailability, fetchApartments } from '../../../api/apartments.js'
import Sidebar from '../../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../../shared/hooks/useCurrentRole.jsx'
import { createInitialBookingDates } from '../../../shared/utils/bookingDates.js'
import CreateListing from '../createalisting/createlisting.jsx'
import GetAListing from '../getalisting/getalisting.jsx'
import SummaryCards from './summary cards/summarycard.jsx'
import ApartmentListPanel from './apartmentlistpanel/apartmentlistpanel.jsx'
import ListingsFilters from './listingfilters/listingfilters.jsx'
import { filterApartments, getCities, sumBedsByGender } from './listingUtils.js'
import './listings.css'

function Listings() {
  const { role, isSidebarOpen } = useCurrentRole()

  // Apartment list
  const [apartments, setApartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  // Availability for the selected dates
  const [stayDates, setStayDates] = useState(createInitialBookingDates)
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0)
  const [availability, setAvailability] = useState({
    startsOn: '',
    endsOn: '',
    results: [],
    error: '',
  })

  // Filters, selection and messages
  const [selectedCity, setSelectedCity] = useState('')
  const [searchText, setSearchText] = useState('')
  const [selectedPropertyId, setSelectedPropertyId] = useState(null)
  const [apartmentToEdit, setApartmentToEdit] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')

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

  function refreshAvailability() {
    setAvailabilityAttempt((attempt) => attempt + 1)
  }

  function handleRetryLoad() {
    setIsLoading(true)
    setLoadAttempt((attempt) => attempt + 1)
  }

  function handleApartmentCreated(apartment) {
    setApartments((currentApartments) => [
      apartment,
      ...currentApartments.filter((item) => item.id !== apartment.id),
    ])
    refreshAvailability()
    setLoadError('')
    setSuccessMessage(`${apartment.name} has been added to your apartments.`)
  }

  function handleApartmentUpdated(apartment) {
    setApartments((currentApartments) =>
      currentApartments.map((item) => (item.id === apartment.id ? apartment : item)),
    )
    refreshAvailability()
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
    refreshAvailability()
    setSelectedPropertyId(null)
    setSuccessMessage(`${deletedApartment?.name || 'Apartment'} has been deleted.`)
  }

  function handleClearFilters() {
    setSelectedCity('')
    setSearchText('')
  }

  // Values derived from the state above
  const totalFlats = apartments.reduce((total, apartment) => total + apartment.total_flats, 0)
  const availabilityIsCurrent = availability.startsOn === stayDates.startsOn
    && availability.endsOn === stayDates.endsOn
  const availabilityReady = availabilityIsCurrent
    && !availability.error
    && !isLoading
    && !loadError
  const availabilityByApartment = availabilityReady
    ? new Map(availability.results.map((result) => [result.apartment_id, result]))
    : null
  const genderBeds = sumBedsByGender(apartments, availabilityByApartment)
  const cities = getCities(apartments)
  const filteredApartments = filterApartments(apartments, selectedCity, searchText)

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
              <ListingsFilters
                cities={cities}
                onCityChange={setSelectedCity}
                onSearchChange={setSearchText}
                onStayDatesChange={setStayDates}
                searchText={searchText}
                selectedCity={selectedCity}
                stayDates={stayDates}
              />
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
            availableByGender={availabilityReady ? genderBeds.available : null}
            capacityByGender={availabilityReady ? genderBeds.capacity : null}
            genderSummaryLoading={!availabilityIsCurrent || isLoading}
            isLoading={isLoading}
            showGenderSummary
            totalFlats={totalFlats}
          />

          {availabilityIsCurrent && availability.error && (
            <div className="availability-error" role="alert">
              <span>Unable to load availability: {availability.error}</span>
              <button className="text-button" onClick={refreshAvailability} type="button">
                Try again
              </button>
            </div>
          )}

          <div className="workspace-grid">
            <ApartmentListPanel
              apartments={apartments}
              availabilityByApartment={availabilityByApartment}
              filteredApartments={filteredApartments}
              isLoading={isLoading}
              loadError={loadError}
              onClearFilters={handleClearFilters}
              onRetry={handleRetryLoad}
              onSelectApartment={setSelectedPropertyId}
              searchText={searchText}
              selectedCity={selectedCity}
            />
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
