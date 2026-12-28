import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Sidebar from '../../../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../../../shared/hooks/useCurrentRole.jsx'
import { fetchStays } from '../../../../api/stays.js'
import StayFilters, { EMPTY_FILTERS } from './stayfilters/stayfilters.jsx'
import './livestays.css'

const PAGE_SIZE = 100
const PERIODS = [['live', 'Live stays'], ['past', 'Past stays'], ['all', 'All stays']]
const HEADINGS = ['Employee ID', 'Name', 'Email', 'Gender', 'Apartment', 'City',
  'Flat', 'Room', 'Bed', 'Check-in', 'Check-out']

// Requests 100 rows at a time until none are left
async function fetchAllStays(period, signal) {
  const allStays = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await fetchStays({ period, limit: PAGE_SIZE, offset, signal })
    allStays.push(...page)
    if (page.length < PAGE_SIZE) return allStays
  }
}

function LiveStays() {
  const { role, isSidebarOpen } = useCurrentRole()
  const [stays, setStays] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [period, setPeriod] = useState('live')
  const [filters, setFilters] = useState(EMPTY_FILTERS)

  // Fetches when the page opens, the tab changes or you retry
  useEffect(() => {
    const controller = new AbortController()

    fetchAllStays(period, controller.signal)
      .then((results) => {
        setStays(results)
        setLoadError('')
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [loadAttempt, period])

  function changePeriod(nextPeriod) {
    if (nextPeriod === period) return
    setStays([])
    setIsLoading(true)
    setLoadError('')
    setPeriod(nextPeriod)
  }

  function handleRetry() {
    setIsLoading(true)
    setLoadError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  const filteredStays = stays.filter((stay) =>
    (!filters.city || stay.city === filters.city)
    && (!filters.apartmentName || stay.apartment_name === filters.apartmentName)
    && (!filters.flatNumber || stay.flat_number === filters.flatNumber)
    && (!filters.roomLabel || stay.room_label === filters.roomLabel),
  )

  if (role !== 'admin' && role !== 'superadmin') {
    return null
  }

  return (
    <div className={`admin-layout ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <Sidebar />

      <main className="main-content" id="main-content">
        <div className="page-content">
          <Link className="live-stays-back" to="/apartments">← Back to apartments</Link>
          <h1>Stays</h1>
          <p>Stays across all apartments.</p>

          <div className="stay-tabs">
            {PERIODS.map(([value, label]) => (
              <button
                aria-pressed={period === value}
                key={value}
                onClick={() => changePeriod(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>

          <StayFilters filters={filters} onChange={setFilters} />

          {isLoading && <p role="status">Loading…</p>}

          {!isLoading && loadError && (
            <div role="alert">
              <span>{loadError} </span>
              <button onClick={handleRetry} type="button">Try again</button>
            </div>
          )}

          {!isLoading && !loadError && filteredStays.length === 0 && (
            <p>No stays found.</p>
          )}

          {!isLoading && !loadError && filteredStays.length > 0 && (
            <div className="live-stays-table-wrap">
              <table className="live-stays-table">
                <thead>
                  <tr>
                    {HEADINGS.map((heading) => (
                      <th key={heading} scope="col">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredStays.map((stay) => (
                    <tr key={`${stay.apartment_name}-${stay.flat_number}-${stay.room_label}-${stay.bed_number}-${stay.employee_id}-${stay.starts_on}`}>
                      <td>{stay.employee_id}</td>
                      <td>{stay.name}</td>
                      <td>{stay.email || '—'}</td>
                      <td>{stay.gender}</td>
                      <td>{stay.apartment_name}</td>
                      <td>{stay.city}</td>
                      <td>{stay.flat_number}</td>
                      <td>{stay.room_label}</td>
                      <td>{stay.bed_number}</td>
                      <td>{stay.starts_on}</td>
                      <td>{stay.ends_on}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default LiveStays
