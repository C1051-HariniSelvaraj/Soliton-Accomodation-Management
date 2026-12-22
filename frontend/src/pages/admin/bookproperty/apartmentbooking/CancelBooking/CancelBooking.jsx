import { useState } from 'react'
import { cancelRoomBooking } from '../../../../../api/apartments.js'
import './CancelBooking.css'

function CancelBooking({ apartmentId, booking, onCancelled }) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const [isCancelling, setIsCancelling] = useState(false)

  async function handleConfirmCancellation() {
    setError('')
    setIsCancelling(true)
    try {
      await cancelRoomBooking(apartmentId, booking.id)
      setIsConfirmOpen(false)
      onCancelled()
    } catch (cancelError) {
      setError(
        cancelError instanceof Error
          ? cancelError.message
          : 'Unable to cancel this booking.',
      )
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <>
      <button
        className="booking-cancel-booking"
        disabled={isCancelling}
        onClick={() => {
          setError('')
          setIsConfirmOpen(true)
        }}
        type="button"
      >
        Cancel booking
      </button>
      {isConfirmOpen && (
        <div className="booking-cancel-overlay">
          <section
            aria-describedby="booking-cancel-description"
            aria-labelledby="booking-cancel-heading"
            aria-modal="true"
            className="booking-cancel-confirmation"
            role="alertdialog"
          >
            <h3 id="booking-cancel-heading">Cancel this booking?</h3>
            <p id="booking-cancel-description">
              Cancel {booking.occupant_name}’s booking ({booking.employee_id}) from{' '}
              {booking.starts_on} to {booking.ends_on}? This will make the bed available again.
            </p>
            {error && <p className="booking-cancel-error" role="alert">{error}</p>}
            <div className="booking-cancel-actions">
              <button
                className="booking-cancel-confirm"
                disabled={isCancelling}
                onClick={handleConfirmCancellation}
                type="button"
              >
                {isCancelling ? 'Cancelling…' : 'Confirm cancellation'}
              </button>
              <button
                autoFocus
                className="booking-cancel-keep"
                disabled={isCancelling}
                onClick={() => setIsConfirmOpen(false)}
                type="button"
              >
                Keep booking
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}

export default CancelBooking