import './LocationFilter.css'

function LocationFilter({ cities, onChange, selectedCity, id = 'location-filter' }) {
  return (
    <div className="location-filter">
      <label htmlFor={id}>Filter by location</label>
      <select
        id={id}
        onChange={(event) => onChange(event.target.value)}
        value={selectedCity}
      >
        <option value="">All locations</option>
        {cities.map((city) => (
          <option key={city} value={city}>{city}</option>
        ))}
      </select>
    </div>
  )
}

export default LocationFilter
