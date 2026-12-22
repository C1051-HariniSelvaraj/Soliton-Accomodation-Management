import { useEffect, useState } from 'react'
import BookProperty from './pages/admin/bookproperty/BookProperty.jsx'
import EmployeeProperties from './pages/employee/EmployeeProperties.jsx'
import Listings from './pages/admin/listings/listings.jsx'
import CurrentRoleProvider from './shared/hooks/CurrentRoleProvider.jsx'
import { useCurrentRole } from './shared/hooks/useCurrentRole.jsx'

function getRequestedPage() {
  if (window.location.hash === '#book-property') {
    return 'book-property'
  }
  if (window.location.hash === '#property-list') {
    return 'properties'
  }
  if (window.location.hash === '#employee-view') {
    return 'employee-view'
  }
  return null
}

function getDefaultPageForRole(role) {
  return role === 'employee' ? 'employee-view' : 'properties'
}

function getHashForPage(page) {
  if (page === 'properties') {
    return '#property-list'
  }
  return page === 'book-property' ? '#book-property' : '#employee-view'
}

function canViewPage(role, page) {
  if (role === 'superadmin') {
    return ['properties', 'book-property', 'employee-view'].includes(page)
  }
  if (role === 'admin') {
    return page === 'properties' || page === 'book-property'
  }
  return page === 'employee-view'
}

function AppContent() {
  const { role } = useCurrentRole()
  const [currentPage, setCurrentPage] = useState(() => getDefaultPageForRole(role))

  useEffect(() => {
    function syncRoute() {
      const requestedPage = getRequestedPage()
      const defaultPage = getDefaultPageForRole(role)
      const allowedPage = requestedPage && canViewPage(role, requestedPage)
        ? requestedPage
        : defaultPage

      if (requestedPage !== allowedPage && window.location.hash !== getHashForPage(allowedPage)) {
        window.location.hash = getHashForPage(allowedPage)
      }

      setCurrentPage(allowedPage)
    }

    syncRoute()
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [role])

  if (currentPage === 'book-property') {
    return <BookProperty />
  }
  if (currentPage === 'employee-view') {
    return <EmployeeProperties />
  }
  return <Listings />
}

function App() {
  return (
    <CurrentRoleProvider>
      <AppContent />
    </CurrentRoleProvider>
  )
}

export default App
