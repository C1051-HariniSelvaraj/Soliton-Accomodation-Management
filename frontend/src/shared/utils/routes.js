export function getDefaultPathForRole(role) {
  return role === 'employee' ? '/employee-view' : '/apartments'
}
