import { addOneDay, formatLocalDate } from '../../../shared/utils/bookingDates.js'
import './daterangefilter.css'

// Check-in / check-out inputs.
//
// - `startsOn` and `endsOn` are 'YYYY-MM-DD' strings.
// - `onChange` receives the next `{ startsOn, endsOn }`, so a state setter such
//   as `setStayDates` can be passed straight in.
// - Check-out is always at least one day after check-in. Moving check-in past
//   check-out pushes check-out forward. Choosing a check-out on or before
//   check-in resets it to the day after check-in.
// - `minCheckIn` defaults to tomorrow. Pass '' to allow any check-in date.
function DateRangeFilter({
  startsOn,
  endsOn,
  onChange,
  minCheckIn,
  idPrefix = 'date-range',
  startLabel = 'Check-in',
  endLabel = 'Check-out',
  ariaLabel = 'Stay dates',
  hint = '',
}) {
  const earliestCheckIn = minCheckIn === undefined
    ? addOneDay(formatLocalDate(new Date()))
    : minCheckIn
  const startId = `${idPrefix}-start`
  const endId = `${idPrefix}-end`

  function handleStartsOnChange(event) {
    const nextStartsOn = event.target.value
    if (!nextStartsOn) {
      return
    }

    onChange({
      startsOn: nextStartsOn,
      endsOn: endsOn <= nextStartsOn ? addOneDay(nextStartsOn) : endsOn,
    })
  }

  function handleEndsOnChange(event) {
    const nextEndsOn = event.target.value
    if (!nextEndsOn) {
      return
    }

    onChange({
      startsOn,
      endsOn: nextEndsOn <= startsOn ? addOneDay(startsOn) : nextEndsOn,
    })
  }

  return (
    <div aria-label={ariaLabel} className="date-range-filter" role="group">
      <div className="date-range-filter-field">
        <label htmlFor={startId}>{startLabel}</label>
        <input
          id={startId}
          min={earliestCheckIn || undefined}
          onChange={handleStartsOnChange}
          type="date"
          value={startsOn}
        />
      </div>
      <div className="date-range-filter-field">
        <label htmlFor={endId}>{endLabel}</label>
        <input
          id={endId}
          min={addOneDay(startsOn)}
          onChange={handleEndsOnChange}
          type="date"
          value={endsOn}
        />
      </div>
      {hint && <p className="date-range-filter-hint">{hint}</p>}
    </div>
  )
}

export default DateRangeFilter
