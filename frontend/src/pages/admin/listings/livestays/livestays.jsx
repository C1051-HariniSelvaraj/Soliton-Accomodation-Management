import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Sidebar from '../../../../components/sidebar/Sidebar.jsx'
import { useCurrentRole } from '../../../../shared/hooks/useCurrentRole.jsx'
import { fetchLiveStays } from '../../../../api/stays.js'
import StayFilters, { EMPTY_FILTERS } from './stayfilters/stayfilters.jsx'
import './livestays.css'

const PAGE_SIZE = 100

//Requests 100 rows at a time until none are left
async function fetchAllLiveStays(signal) {
  const allStays = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await fetchLiveStays({ limit: PAGE_SIZE, offset, signal })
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

  //Starts the fetch when the page opens or you retry
  useEffect(() => {
    const controller = new AbortController() //to cancel an onngoing api request

    fetchAllLiveStays(controller.signal) //backend api call
      .then((results) => {
        setStays(results)
        setLoadError('')
      })
      .catch((error) => { //if the req was canceled intentionally , dont set the error
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort() // cleanup function to cancel the req if the component unmounts
  }, [loadAttempt])

  function handleRetry() { //retries the api request
    setIsLoading(true)
    setLoadError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  const [filters, setFilters] = useState(EMPTY_FILTERS)

  const filteredStays = stays.filter((stay) =>
    (!filters.apartmentName || stay.apartment_name === filters.apartmentName)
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
          <h1>Live stays</h1>
          <p>People currently staying across all apartments.</p>

          <StayFilters filters={filters} onChange={setFilters} />

          {isLoading && <p role="status">Loading…</p>}

          {!isLoading && loadError && (
            <div role="alert">
              <span>{loadError} </span>
              <button onClick={handleRetry} type="button">Try again</button>
            </div>
          )}

          {!isLoading && !loadError && stays.length === 0 && (
            <p>Nobody is staying right now.</p>
          )}

          {!isLoading && !loadError && stays.length > 0 && (
            <div className="live-stays-table-wrap">
              <table className="live-stays-table">
                <thead>
                  <tr>
                    {['Employee ID', 'Name', 'Email', 'Gender', 'Apartment', 'City',
                      'Flat', 'Room', 'Bed', 'Check-in', 'Check-out'].map((heading) => (
                      <th key={heading} scope="col">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stays.map((stay) => (
                    <tr key={`${stay.apartment_name}-${stay.flat_number}-${stay.room_label}-${stay.bed_number}-${stay.employee_id}`}>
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