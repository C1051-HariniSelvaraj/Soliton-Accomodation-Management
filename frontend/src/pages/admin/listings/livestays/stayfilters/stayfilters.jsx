import { useEffect, useState } from 'react'
import { fetchApartment, fetchApartments } from '../../../../../api/apartments.js'
import './stayfilters.css'

export const EMPTY_FILTERS = {
  apartmentId: '',
  apartmentName: '',
  flatNumber: '',
  roomLabel: '',
}

function StayFilters({ filters, onChange }) {
  const [apartments, setApartments] = useState([])
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')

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
    if (!filters.apartmentId) return undefined
    const controller = new AbortController()

    fetchApartment(filters.apartmentId, { signal: controller.signal })
      .then((result) => {
        setDetails(result)
        setError('')
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })

    return () => controller.abort()
  }, [filters.apartmentId])

  // Ignore details left over from a previously selected apartment
  const flats = details && String(details.id) === filters.apartmentId ? details.flats : []
  const selectedFlat = flats.find((flat) => String(flat.flat_number) === filters.flatNumber)
  const rooms = selectedFlat?.rooms ?? []

  function handleApartmentChange(event) {
    const id = event.target.value
    const apartment = apartments.find((item) => String(item.id) === id)
    onChange({ ...EMPTY_FILTERS, apartmentId: id, apartmentName: apartment?.name ?? '' })
  }

  return (
    <div className="stay-filters">
      <label>
        Apartment
        <select value={filters.apartmentId} onChange={handleApartmentChange}>
          <option value="">All apartments</option>
          {apartments.map((apartment) => (
            <option key={apartment.id} value={apartment.id}>{apartment.name}</option>
          ))}
        </select>
      </label>

      <label>
        Flat no.
        <select
          disabled={!filters.apartmentId}
          onChange={(event) => onChange({ ...filters, flatNumber: event.target.value, roomLabel: '' })}
          value={filters.flatNumber}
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
          disabled={!filters.flatNumber}
          onChange={(event) => onChange({ ...filters, roomLabel: event.target.value })}
          value={filters.roomLabel}
        >
          <option value="">All rooms</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.room_label}>{room.room_label}</option>
          ))}
        </select>
      </label>

      <button onClick={() => onChange(EMPTY_FILTERS)} type="button">Clear filters</button>

      {error && <p className="stay-filters-error" role="alert">{error}</p>}
    </div>
  )
}

export default StayFilters
