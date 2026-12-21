import { Building2 } from 'lucide-react'
import './Sidebar.css'

function Sidebar() {
  return (
    <aside className="sidebar">
      <a className="brand" href="#main-content" aria-label="Soliton Accommodation management home">
        <span className="brand-mark">
          <Building2 aria-hidden="true" />
        </span>
        <span className="brand-name">Soliton Accommodation management</span>
      </a>

      <div className="sidebar-label">WORKSPACE</div>
      <nav aria-label="Admin navigation" className="sidebar-nav">
        <a className="nav-item nav-item-active" href="#property-list">
          <Building2 aria-hidden="true" />
          <span>Properties</span>
          <span className="nav-indicator" />
        </a>
      </nav>

      <div className="sidebar-footer">
        <div className="admin-avatar" aria-hidden="true">A</div>
        <div>
          <strong>Administrator</strong>
          <span>Property manager</span>
        </div>
        <span className="online-indicator" aria-label="Online" />
      </div>
    </aside>
  )
}

export default Sidebar
