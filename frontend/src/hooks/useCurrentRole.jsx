import { createContext, useContext } from 'react'

export const CurrentRoleContext = createContext(null)
const AVAILABLE_ROLES = ['admin', 'employee', 'superadmin']
const developmentEmail = import.meta.env.DEV
  ? import.meta.env.VITE_SUPERADMIN_EMAIL?.trim() || ''
  : ''

function getConfiguredRole() {
  if (!import.meta.env.DEV) {
    return 'employee'
  }

  const configuredRole = import.meta.env.VITE_APP_ROLE?.trim().toLowerCase()
  if (!AVAILABLE_ROLES.includes(configuredRole)) {
    return 'employee'
  }
  return configuredRole === 'superadmin' && !developmentEmail ? 'employee' : configuredRole
}

export const configuredRole = getConfiguredRole()

export function useCurrentRole() {
  const currentRole = useContext(CurrentRoleContext)
  if (!currentRole) {
    throw new Error('useCurrentRole must be used inside CurrentRoleProvider.')
  }
  return currentRole
}
