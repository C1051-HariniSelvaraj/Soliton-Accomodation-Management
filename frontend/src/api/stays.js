import { API_BASE_URL, readResponse } from './apartments.js'

export async function fetchLiveStays({ limit = 100, offset = 0, signal } = {}) {
  const query = new URLSearchParams({ limit, offset })
  const response = await fetch(`${API_BASE_URL}/admin/stays/live?${query}`, { signal })
  return readResponse(response)
}