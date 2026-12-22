import { useEffect, useState } from 'react'
import BookProperty from './pages/admin/bookproperty/BookProperty.jsx'
import Listings from './pages/admin/listings/listings.jsx'

function getCurrentPage() {
  return window.location.hash === '#book-property' ? 'book-property' : 'properties'
}

function App() {
  const [currentPage, setCurrentPage] = useState(getCurrentPage)

  useEffect(() => {
    function handleHashChange() {
      setCurrentPage(getCurrentPage())
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return currentPage === 'book-property' ? <BookProperty /> : <Listings />
}

export default App
