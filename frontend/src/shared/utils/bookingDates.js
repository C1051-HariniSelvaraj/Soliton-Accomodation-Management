export function formatLocalDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addOneDay(dateString) {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + 1)
  return formatLocalDate(date)
}

export function createInitialBookingDates() {
  const startsOn = addOneDay(formatLocalDate(new Date()))
  return { startsOn, endsOn: addOneDay(startsOn) }
}
