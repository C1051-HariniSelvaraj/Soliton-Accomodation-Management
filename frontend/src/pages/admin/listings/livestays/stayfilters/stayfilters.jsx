import { useEffect, useState } from 'react'
import { fetchApartment, fetchApartments } from '../../../../../api/apartments.js'
import LocationFilter from '../../../../../components/filters/location-filter/LocationFilter.jsx'
import './stayfilters.css'

export const EMPTY_FILTERS = {
  city: '',
  apartmentId: '',
  apartmentName: '',
  flatNumber: '',
  roomLabel: '',
}

function StayFilters({ filters, onChange }) {
  const [apartments, setApartments] = useState([])
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')
  // What is selected in the dropdowns but not yet applied
  const [draft, setDraft] = useState(filters)

  useEffect(() => {
    const controller = new AbortController()

    fetchApartments({ signal: controller.signal })
      .then(setApartments)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })

    return () => controller.abort()
  }, [])

  // Load flats and rooms for the chosen apartment
  useEffect(() => {
    if (!draft.apartmentId) return undefined
    const controller = new AbortController()

    fetchApartment(draft.apartmentId, { signal: controller.signal })
      .then((result) => {
        setDetails(result)
        setError('')
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })

    return () => controller.abort()
  }, [draft.apartmentId])

  // The apartment list follows the chosen location
  const cities = [...new Set(apartments.map((apartment) => apartment.city))].sort()
  const cityApartments = apartments.filter(
    (apartment) => !draft.city || apartment.city === draft.city,
  )

  // Ignore details left over from a previously selected apartment
  const flats = details && String(details.id) === draft.apartmentId ? details.flats : []
  const selectedFlat = flats.find((flat) => String(flat.flat_number) === draft.flatNumber)
  const rooms = selectedFlat?.rooms ?? []

  function handleCityChange(city) {
    setDraft({ ...EMPTY_FILTERS, city })
  }

  function handleApartmentChange(event) {
    const id = event.target.value
    const apartment = apartments.find((item) => String(item.id) === id)
    setDraft({
      ...EMPTY_FILTERS,
      city: draft.city,
      apartmentId: id,
      apartmentName: apartment?.name ?? '',
    })
  }

  function handleSearch(event) {
    event.preventDefault()
    onChange(draft)
  }

  function handleClear() {
    setDraft(EMPTY_FILTERS)
    onChange(EMPTY_FILTERS)
  }

  return (
    <form className="stay-filters" onSubmit={handleSearch}>
      <LocationFilter
        cities={cities}
        id="stay-location-filter"
        onChange={handleCityChange}
        selectedCity={draft.city}
      />

      <label>
        Apartment
        <select value={draft.apartmentId} onChange={handleApartmentChange}>
          <option value="">All apartments</option>
          {cityApartments.map((apartment) => (
            <option key={apartment.id} value={apartment.id}>{apartment.name}</option>
          ))}
        </select>
      </label>

      <label>
        Flat no.
        <select
          disabled={!draft.apartmentId}
          onChange={(event) => setDraft({ ...draft, flatNumber: event.target.value, roomLabel: '' })}
          value={draft.flatNumber}
        >
          <option value="">All flats</option>
          {flats.map((flat) => (
            <option key={flat.id} value={flat.flat_number}>{flat.flat_number}</option>
          ))}
        </select>
      </label>

      <label>
        Room no.
        <select
          disabled={!draft.flatNumber}
          onChange={(event) => setDraft({ ...draft, roomLabel: event.target.value })}
          value={draft.roomLabel}
        >
          <option value="">All rooms</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.room_label}>{room.room_label}</option>
          ))}
        </select>
      </label>

      <button className="stay-filters-search" type="submit">Search</button>
      <button onClick={handleClear} type="button">Clear filters</button>

      {error && <p className="stay-filters-error" role="alert">{error}</p>}
    </form>
  )
}

export default StayFilters
