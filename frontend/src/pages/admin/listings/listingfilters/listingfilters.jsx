import { Search } from 'lucide-react'
import LocationFilter from '../../../../components/filters/location-filter/LocationFilter.jsx'
import { addOneDay } from '../../../../shared/utils/bookingDates.js'
import './listingfilters.css'

// Location, check-in / check-out dates and name search.
// `onStayDatesChange` is the state setter, so it accepts a function.
function ListingsFilters({
  cities,
  selectedCity,
  onCityChange,
  stayDates,
  onStayDatesChange,
  searchText,
  onSearchChange,
}) {
  function handleStartsOnChange(event) {
    const startsOn = event.target.value
    if (!startsOn) {
      return
    }
    onStayDatesChange((currentDates) => ({
      startsOn,
      endsOn: currentDates.endsOn <= startsOn
        ? addOneDay(startsOn)
        : currentDates.endsOn,
    }))
  }

  function handleEndsOnChange(event) {
    if (event.target.value) {
      onStayDatesChange((currentDates) => ({
        ...currentDates,
        endsOn: event.target.value,
      }))
    }
  }

  return (
    <>
      <LocationFilter
        cities={cities}
        onChange={onCityChange}
        selectedCity={selectedCity}
      />
      <div className="apartment-date-range">
        <label htmlFor="apartments-start-date">Check in</label>
        <input
          id="apartments-start-date"
          onChange={handleStartsOnChange}
          type="date"
          value={stayDates.startsOn}
        />
        <label htmlFor="apartments-end-date">Check out</label>
        <input
          id="apartments-end-date"
          min={addOneDay(stayDates.startsOn)}
          onChange={handleEndsOnChange}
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
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by apartment name"
            type="search"
            value={searchText}
          />
        </span>
      </label>
    </>
  )
}

export default ListingsFilters
