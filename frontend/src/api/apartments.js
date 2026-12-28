export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

export async function readResponse(response) {
  const contentType = response.headers.get('content-type') || ''
  const responseBody = await response.text()
  let payload

  if (contentType.includes('application/json') && responseBody) {
    try {
      payload = JSON.parse(responseBody)
    } catch {
      throw new Error('The API returned invalid JSON.')
    }
  }

  if (!response.ok) {
    const detail = payload?.detail || responseBody.trim()
    const message = Array.isArray(detail)
      ? detail.map((issue) => issue.msg).join(', ')
      : detail || `The API returned HTTP ${response.status}.`
    const requestId = payload?.error_id || response.headers.get('x-request-id')

    throw new Error(requestId ? `${message} (Request ID: ${requestId})` : message)
  }

  if (response.status === 204) {
    return null
  }

  if (!payload) {
    throw new Error('The API returned an unexpected response.')
  }

  return payload
}

export async function fetchApartments({ signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/apartments?limit=100`, { signal })
  return readResponse(response)
}

export async function fetchApartment(apartmentId, { signal } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/apartments/${encodeURIComponent(apartmentId)}`,
    { signal },
  )
  return readResponse(response)
}

export async function createApartment(apartment) {
  const response = await fetch(`${API_BASE_URL}/apartments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apartment),
  })

  return readResponse(response)
}

export async function updateApartment(apartmentId, apartment) {
  const response = await fetch(`${API_BASE_URL}/apartments/${encodeURIComponent(apartmentId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apartment),
  })

  return readResponse(response)
}

export async function deleteApartment(apartmentId) {
  const response = await fetch(`${API_BASE_URL}/apartments/${encodeURIComponent(apartmentId)}`, {
    method: 'DELETE',
  })

  return readResponse(response)
}

export async function fetchRoomBookings(apartmentId, startsOn, endsOn, { signal } = {}) {
  const query = new URLSearchParams({ starts_on: startsOn, ends_on: endsOn })
  const response = await fetch(
    `${API_BASE_URL}/apartments/${encodeURIComponent(apartmentId)}/bookings?${query}`,
    { signal },
  )

  return readResponse(response)
}

export async function fetchApartmentAvailability(startsOn, endsOn, { signal } = {}) {
  const query = new URLSearchParams({ starts_on: startsOn, ends_on: endsOn })
  const response = await fetch(`${API_BASE_URL}/apartments/availability?${query}`, { signal })
  return readResponse(response)
}

export async function createRoomBooking(apartmentId, booking) {
  const response = await fetch(
    `${API_BASE_URL}/apartments/${encodeURIComponent(apartmentId)}/bookings`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking),
    },
  )

  return readResponse(response)
}

export async function cancelRoomBooking(apartmentId, bookingId) {
  const response = await fetch(
    `${API_BASE_URL}/apartments/${encodeURIComponent(apartmentId)}/bookings/${encodeURIComponent(bookingId)}`,
    { method: 'DELETE' },
  )

  return readResponse(response)
}
