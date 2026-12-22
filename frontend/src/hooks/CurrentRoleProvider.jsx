import { configuredRole, CurrentRoleContext } from './useCurrentRole.jsx'

function CurrentRoleProvider({ children }) {
  return (
    <CurrentRoleContext.Provider
      value={{
        role: configuredRole,
        isSuperadmin: configuredRole === 'superadmin',
      }}
    >
      {children}
    </CurrentRoleContext.Provider>
  )
}

export default CurrentRoleProvider
