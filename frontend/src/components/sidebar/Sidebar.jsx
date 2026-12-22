import { BedDouble, Building2, Menu, X } from 'lucide-react'
import { useCurrentRole } from '../../shared/hooks/useCurrentRole.jsx'
import './Sidebar.css'

function Sidebar({ activePage = 'properties' }) {
  const { role, isSuperadmin, isSidebarOpen, toggleSidebar, closeSidebar } = useCurrentRole()

  const roleLabel = role === 'superadmin'
    ? 'Superadmin'
    : role === 'admin' ? 'Administrator' : 'Employee'
  const roleDescription = role === 'superadmin'
    ? 'Full workspace access'
    : role === 'admin' ? 'Property manager' : 'Accommodation user'

  return (
    <>
      <button
        aria-controls="app-sidebar"
        aria-expanded={isSidebarOpen}
        aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        className={`sidebar-toggle${isSidebarOpen ? ' sidebar-toggle-open' : ''}`}
        onClick={toggleSidebar}
        type="button"
      >
        {isSidebarOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <button
        aria-hidden={!isSidebarOpen}
        aria-label="Close sidebar"
        className={`sidebar-backdrop${isSidebarOpen ? ' sidebar-backdrop-visible' : ''}`}
        inert={!isSidebarOpen}
        onClick={closeSidebar}
        type="button"
      />
      <aside
        aria-hidden={!isSidebarOpen}
        className={`sidebar${isSidebarOpen ? ' sidebar-visible' : ''}`}
        id="app-sidebar"
        inert={!isSidebarOpen}
      >
        <a className="brand" href="#main-content" aria-label="Soliton Accommodation management home">
          <span className="brand-mark">
            <Building2 aria-hidden="true" />
          </span>
          <span className="brand-name">Soliton Accommodation management</span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav aria-label="Workspace navigation" className="sidebar-nav">
          {(role === 'admin' || isSuperadmin) && (
            <a
              aria-current={activePage === 'properties' ? 'page' : undefined}
              className={`nav-item${activePage === 'properties' ? ' nav-item-active' : ''}`}
              href="#property-list"
            >
              <Building2 aria-hidden="true" />
              <span>Apartments</span>
              {activePage === 'properties' && <span className="nav-indicator" />}
            </a>
          )}
          {(role === 'admin' || isSuperadmin) && (
            <a
              aria-current={activePage === 'book-property' ? 'page' : undefined}
              className={`nav-item${activePage === 'book-property' ? ' nav-item-active' : ''}`}
              href="#book-property"
            >
              <BedDouble aria-hidden="true" />
              <span>Book a property</span>
              {activePage === 'book-property' && <span className="nav-indicator" />}
            </a>
          )}
          {(role === 'employee' || isSuperadmin) && (
            <a
              aria-current={activePage === 'employee-view' ? 'page' : undefined}
              className={`nav-item${activePage === 'employee-view' ? ' nav-item-active' : ''}`}
              href="#employee-view"
            >
              <BedDouble aria-hidden="true" />
              <span>Employee view</span>
              {activePage === 'employee-view' && <span className="nav-indicator" />}
            </a>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="admin-avatar" aria-hidden="true">A</div>
          <div>
            <strong>{roleLabel}</strong>
            <span>{roleDescription}</span>
          </div>
          <span className="online-indicator" aria-label="Online" />
        </div>
      </aside>
    </>
  )
}

export default Sidebar
