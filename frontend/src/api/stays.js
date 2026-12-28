import { API_BASE_URL, readResponse } from './apartments.js'

export async function fetchStays({ period = 'live', limit = 100, offset = 0, signal } = {}) {
  const query = new URLSearchParams({ period, limit, offset })
  const response = await fetch(`${API_BASE_URL}/admin/stays?${query}`, { signal })
  return readResponse(response)
}