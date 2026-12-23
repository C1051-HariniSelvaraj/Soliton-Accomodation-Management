import { BedDouble } from 'lucide-react'
import CancelBooking from '../CancelBooking/CancelBooking.jsx'
import './BedGrid.css'

function BedGrid({
  apartmentId,
  bookings,
  dateRangeValid,
  flats,
  isLoadingBookings,
  onBedSelect,
  onBookingCancelled,
  selectedBed,
}) {
  return (
    <div className="booking-flats">
      {flats.map((flat) => (
        <section aria-label={flat.flat_number} className="booking-flat" key={flat.id}>
          <h3>{flat.flat_number}</h3>
          {flat.rooms.length === 0 ? (
            <p className="booking-no-rooms">No bedrooms are recorded for this flat.</p>
          ) : (
            <div className="booking-rooms">
              {flat.rooms.map((room) => {
                const roomBookings = bookings.filter((booking) => booking.room_id === room.id)
                const bookingByBed = new Map(
                  roomBookings.map((booking) => [booking.bed_number, booking]),
                )

                return (
                  <article className="booking-room" key={room.id}>
                    <div className="booking-room-heading">
                      <h4>{room.room_label}</h4>
                      <span>{room.capacity} bed{room.capacity === 1 ? '' : 's'}</span>
                    </div>
                    <div className="booking-bed-grid">
                      {Array.from({ length: room.capacity }, (_, index) => {
                        const bedNumber = index + 1
                        const booking = bookingByBed.get(bedNumber)
                        const isSelected = selectedBed?.roomId === room.id
                          && selectedBed.bedNumber === bedNumber
                        const bedLabel = `Bed ${bedNumber}, ${room.room_label}, ${flat.flat_number}`
                        const occupantLabel = booking
                          ? `${booking.occupant_name}, ${booking.employee_id}, ${booking.employee_email || ''}, ${booking.gender}, ${booking.starts_on} to ${booking.ends_on}`
                          : undefined

                        return (
                          <div className="booking-bed-slot" key={bedNumber}>
                            <div
                              aria-label={occupantLabel}
                              className="booking-bed-control"
                              role="group"
                              tabIndex={booking ? 0 : undefined}
                            >
                              <button
                                aria-label={`${bedLabel}: ${booking ? 'booked' : 'available'}`}
                                aria-pressed={isSelected}
                                className={`booking-bed${booking ? ' booking-bed-booked' : ''}${isSelected ? ' booking-bed-selected' : ''}`}
                                disabled={Boolean(booking) || !dateRangeValid || isLoadingBookings}
                                onClick={() => onBedSelect({
                                  roomId: room.id,
                                  bedNumber,
                                  roomLabel: room.room_label,
                                  flatNumber: flat.flat_number,
                                })}
                                type="button"
                              >
                                <BedDouble aria-hidden="true" />
                                <span>Bed {bedNumber}</span>
                              </button>
                              {booking && (
                                <div aria-hidden="true" className="booking-bed-tooltip">
                                  <span>
                                    {booking.occupant_name} · {booking.employee_id}
                                  </span>
                                  {booking.employee_email && <span>{booking.employee_email}</span>}
                                  <span>{booking.gender}</span>
                                  <span>{booking.starts_on} to {booking.ends_on}</span>
                                </div>
                              )}
                            </div>
                            {booking && (
                              <CancelBooking
                                apartmentId={apartmentId}
                                booking={booking}
                                onCancelled={onBookingCancelled}
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}

export default BedGrid
