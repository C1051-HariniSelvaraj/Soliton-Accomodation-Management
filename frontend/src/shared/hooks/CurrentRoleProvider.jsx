import { useState } from 'react'
import { configuredRole, CurrentRoleContext } from './useCurrentRole.jsx'

function CurrentRoleProvider({ children }) {
  const [isSidebarOpen, setSidebarOpen] = useState(false)

  function toggleSidebar() {
    setSidebarOpen((isOpen) => !isOpen)
  }

  function closeSidebar() {
    setSidebarOpen(false)
  }

  return (
    <CurrentRoleContext.Provider
      value={{
        role: configuredRole,
        isSuperadmin: configuredRole === 'superadmin',
        isSidebarOpen,
        toggleSidebar,
        closeSidebar,
      }}
    >
      {children}
    </CurrentRoleContext.Provider>
  )
}

export default CurrentRoleProvider
