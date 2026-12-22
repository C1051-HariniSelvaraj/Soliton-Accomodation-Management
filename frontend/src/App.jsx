import { useEffect, useState } from 'react'
import BookProperty from './pages/admin/bookproperty/BookProperty.jsx'
import Listings from './pages/admin/listings/listings.jsx'
import Sidebar from './components/sidebar/Sidebar.jsx'
import CurrentRoleProvider from './hooks/CurrentRoleProvider.jsx'
import { useCurrentRole } from './hooks/useCurrentRole.jsx'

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

function EmployeeView() {
  return (
    <div className="book-property-layout">
      <Sidebar activePage="employee-view" />
      <main className="book-property-main" id="main-content">
        <div className="book-property-content">
          <header className="book-property-heading">
            <p className="eyebrow">EMPLOYEE</p>
            <h1>Employee view</h1>
            <p className="page-description">
              This view is reserved for a separate employee booking page.
            </p>
          </header>
        </div>
      </main>
    </div>
  )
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
    return <EmployeeView />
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
