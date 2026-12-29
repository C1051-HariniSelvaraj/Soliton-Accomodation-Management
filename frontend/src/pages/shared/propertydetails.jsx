import { BedDouble, UserRound, UsersRound } from 'lucide-react'
import './propertydetails.css'

const NO_BOOKED_BEDS = new Set()

// Booked bed numbers per room, from the bookings that overlap the chosen dates.
function groupBookedBeds(bookings) {
  const byRoom = new Map()
  for (const booking of bookings) {
    if (!byRoom.has(booking.room_id)) {
      byRoom.set(booking.room_id, new Set())
    }
    byRoom.get(booking.room_id).add(booking.bed_number)
  }
  return byRoom
}

// One person icon per bed: grey when booked, white when available.
// `bookedBeds` is null when availability is not known, and then the plain
// "2 people" text is shown instead.
function RoomBeds({ room, bookedBeds }) {
  if (!bookedBeds) {
    return (
      <span className="property-details-capacity-text">
        {room.capacity} {room.capacity === 1 ? 'person' : 'people'}
      </span>
    )
  }

  const bedNumbers = Array.from({ length: room.capacity }, (_, index) => index + 1)
  const availableCount = bedNumbers.filter((bedNumber) => !bookedBeds.has(bedNumber)).length
  const label = `${availableCount} of ${room.capacity} ${room.capacity === 1 ? 'bed' : 'beds'} available`

  return (
    <span aria-label={label} className="property-details-beds" role="img">
      {bedNumbers.map((bedNumber) => (
        <span
          className={`property-details-bed ${bookedBeds.has(bedNumber)
            ? 'property-details-bed-booked'
            : 'property-details-bed-available'}`}
          key={bedNumber}
        >
          <UserRound aria-hidden="true" />
        </span>
      ))}
    </span>
  )
}

// The "Flats and bedrooms" section of the property popup (read-only).
// `bookings` is the list of bookings for the chosen dates, or null while it is
// loading or unavailable.
function PropertyDetails({ flats, bookings, startsOn, endsOn }) {
  const bookedBedsByRoom = bookings ? groupBookedBeds(bookings) : null

  return (
    <section aria-labelledby="property-details-heading" className="property-details">
      <div className="property-details-heading-row">
        <h3 id="property-details-heading">Flats and bedrooms</h3>
        {bookedBedsByRoom && (
          <div aria-hidden="true" className="property-details-legend">
            <span>
              <span className="property-details-bed property-details-bed-available">
                <UserRound />
              </span>
              Available
            </span>
            <span>
              <span className="property-details-bed property-details-bed-booked">
                <UserRound />
              </span>
              Booked
            </span>
            {startsOn && endsOn && <span>{startsOn} to {endsOn}</span>}
          </div>
        )}
      </div>

      {flats.length === 0 ? (
        <p className="property-details-empty">
          No flat or bedroom details are available for this property.
        </p>
      ) : (
        <div className="property-details-flat-list">
          {flats.map((flat) => {
            const flatBeds = flat.rooms.reduce((sum, room) => sum + room.capacity, 0)

            return (
              <article className="property-details-flat" key={flat.id}>
                <div className="property-details-flat-heading">
                  <h4>Flat {flat.flat_number}</h4>
                  <div className="property-details-flat-stats">
                    <span>
                      <BedDouble aria-hidden="true" />
                      {flat.bedrooms} bedroom{flat.bedrooms === 1 ? '' : 's'}
                    </span>
                    <span>
                      <UsersRound aria-hidden="true" />
                      {flatBeds} bed{flatBeds === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
                {flat.rooms.length > 0 ? (
                  <ul className="property-details-room-list">
                    {flat.rooms.map((room) => (
                      <li key={room.id}>
                        <span className="property-details-room-name">
                          <BedDouble aria-hidden="true" />
                          {room.room_label}
                        </span>
                        <RoomBeds
                          bookedBeds={
                            bookedBedsByRoom
                              ? bookedBedsByRoom.get(room.id) ?? NO_BOOKED_BEDS
                              : null
                          }
                          room={room}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="property-details-empty">No bedroom details for this flat.</p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default PropertyDetails
