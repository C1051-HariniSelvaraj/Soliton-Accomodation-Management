// Pure helpers for the Listings page (no React).

export function getCities(apartments) {
  return [...new Set(apartments.map((apartment) => apartment.city))]
    .sort((firstCity, secondCity) => firstCity.localeCompare(secondCity))
}

export function filterApartments(apartments, selectedCity, searchText) {
  const normalizedSearch = searchText.trim().toLowerCase()
  return apartments.filter((apartment) => (
    (!selectedCity || apartment.city === selectedCity)
    && apartment.name.toLowerCase().includes(normalizedSearch)
  ))
}

// Total and available beds for Male and Female apartments.
export function sumBedsByGender(apartments, availabilityByApartment) {
  const capacity = { Male: 0, Female: 0 }
  const available = { Male: 0, Female: 0 }
  if (!availabilityByApartment) {
    return { capacity, available }
  }

  for (const apartment of apartments) {
    const result = availabilityByApartment.get(apartment.id)
    const gender = apartment.gender_policy
    if (result && (gender === 'Male' || gender === 'Female')) {
      capacity[gender] += result.total_beds
      available[gender] += result.available_beds
    }
  }
  return { capacity, available }
}
