import { BedDouble, UserRound } from 'lucide-react'
import './bedpicker.css'

// Flats -> rooms -> one button per bed. Booked beds are grey and disabled,
// available beds are white, and the chosen bed is highlighted.
// `bookings` only needs `room_id` and `bed_number`.
function BedPicker({ flats, bookings, selectedBed, disabled, onSelect }) {
  const bookedKeys = new Set(
    (bookings ?? []).map((booking) => `${booking.room_id}:${booking.bed_number}`),
  )

  if (flats.length === 0) {
    return <p className="bed-picker-empty">No flats or rooms are available for this property.</p>
  }

  return (
    <div className="bed-picker">
      {flats.map((flat) => (
        <section aria-label={`Flat ${flat.flat_number}`} className="bed-picker-flat" key={flat.id}>
          <h4>Flat {flat.flat_number}</h4>
          {flat.rooms.length === 0 ? (
            <p className="bed-picker-empty">No bedrooms are recorded for this flat.</p>
          ) : (
            <ul className="bed-picker-rooms">
              {flat.rooms.map((room) => (
                <li className="bed-picker-room" key={room.id}>
                  <span className="bed-picker-room-name">
                    <BedDouble aria-hidden="true" />
                    {room.room_label}
                  </span>
                  <span className="bed-picker-beds">
                    {Array.from({ length: room.capacity }, (_, index) => {
                      const bedNumber = index + 1
                      const isBooked = bookedKeys.has(`${room.id}:${bedNumber}`)
                      const isSelected = selectedBed?.roomId === room.id
                        && selectedBed.bedNumber === bedNumber

                      return (
                        <button
                          aria-label={`Bed ${bedNumber}, ${room.room_label}, Flat ${flat.flat_number}: ${isBooked ? 'booked' : 'available'}`}
                          aria-pressed={isSelected}
                          className={`bed-picker-bed${isBooked ? ' bed-picker-bed-booked' : ''}${isSelected ? ' bed-picker-bed-selected' : ''}`}
                          disabled={isBooked || disabled}
                          key={bedNumber}
                          onClick={() => onSelect({
                            roomId: room.id,
                            bedNumber,
                            roomLabel: room.room_label,
                            flatNumber: flat.flat_number,
                          })}
                          type="button"
                        >
                          <UserRound aria-hidden="true" />
                          <span>Bed {bedNumber}</span>
                        </button>
                      )
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}

export default BedPicker
