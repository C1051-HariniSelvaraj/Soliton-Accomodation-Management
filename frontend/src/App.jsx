import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import EmployeeProperties from './pages/employee/EmployeeProperties.jsx'
import Listings from './pages/admin/listings/listings.jsx'
import CurrentRoleProvider from './shared/hooks/CurrentRoleProvider.jsx'
import { useCurrentRole } from './shared/hooks/useCurrentRole.jsx'
import { getDefaultPathForRole } from './shared/utils/routes.js'
import LiveStays from './pages/admin/listings/livestays/livestays.jsx'

function RequireRole({ allow, children }) {
  const { role, isSuperadmin } = useCurrentRole()

  if (isSuperadmin || allow.includes(role)) {
    return children
  }

  return <Navigate replace to={getDefaultPathForRole(role)} />
}

function AppRoutes() {
  const { role } = useCurrentRole()

  return (
    <Routes>
      <Route
        element={(
          <RequireRole allow={['admin']}>
            <Listings />
          </RequireRole>
        )}
        path="/apartments"
      />
      <Route
        element={(
          <RequireRole allow={['admin']}> {/*checks if the user is admin and allows to access livestays */}
            <LiveStays />
          </RequireRole>
        )}
        path="/live-stays"
      />
      <Route
        element={(
          <RequireRole allow={['employee']}>
            <EmployeeProperties />
          </RequireRole>
        )}
        path="/employee-view"
      />
      <Route element={<Navigate replace to={getDefaultPathForRole(role)} />} path="/" />
      <Route element={<Navigate replace to={getDefaultPathForRole(role)} />} path="*" />
    </Routes>
  )
}

function App() {
  return (
    <CurrentRoleProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </CurrentRoleProvider>
  )
}

export default App
