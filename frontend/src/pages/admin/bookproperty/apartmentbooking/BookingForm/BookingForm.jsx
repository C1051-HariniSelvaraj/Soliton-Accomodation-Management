import { useState } from 'react'
import { createRoomBooking } from '../../../../../api/apartments.js'
import './BookingForm.css'

const GENDER_OPTIONS = [
  'Female',
  'Male',
  'Non-binary',
  'Other',
  'Prefer not to say',
]

function BookingForm({
  apartmentId,
  dates,
  onBookingAttempt,
  onBookingCreated,
  onCancel,
  fixedGender,
  selectedBed,
}) {
  const [occupantName, setOccupantName] = useState('')
  const [gender, setGender] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [employeeEmail, setEmployeeEmail] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)
    try {
      await createRoomBooking(apartmentId, {
        room_id: selectedBed.roomId,
        bed_number: selectedBed.bedNumber,
        occupant_name: occupantName.trim(),
        gender: fixedGender || gender,
        employee_id: employeeId.trim(),
        employee_email: employeeEmail.trim(),
        starts_on: dates.startsOn,
        ends_on: dates.endsOn,
      })
      setOccupantName('')
      setGender('')
      setEmployeeId('')
      setEmployeeEmail('')
      onBookingCreated()
    } catch (bookingError) {
      setError(
        bookingError instanceof Error
          ? bookingError.message
          : 'Unable to book this bed.',
      )
    } finally {
      setIsSaving(false)
      onBookingAttempt()
    }
  }

  return (
    <form className="room-booking-form" onSubmit={handleSubmit}>
      <h3>
        Book Bed {selectedBed.bedNumber}, {selectedBed.roomLabel}, {selectedBed.flatNumber}
      </h3>
      <div className="room-booking-form-grid">
        <label>
          <span>Person’s name</span>
          <input
            autoComplete="name"
            maxLength={255}
            onChange={(event) => setOccupantName(event.target.value)}
            required
            value={occupantName}
          />
        </label>
        {!fixedGender && (
          <label>
            <span>Gender</span>
            <select onChange={(event) => setGender(event.target.value)} required value={gender}>
              <option disabled value="">Select gender</option>
              {GENDER_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span>Employee ID</span>
          <input
            autoComplete="off"
            maxLength={100}
            onChange={(event) => setEmployeeId(event.target.value)}
            required
            value={employeeId}
          />
        </label>
        <label>
          <span>Employee email</span>
          <input
            autoComplete="email"
            maxLength={320}
            onChange={(event) => setEmployeeEmail(event.target.value)}
            required
            type="email"
            value={employeeEmail}
          />
        </label>
      </div>
      {error && <p className="booking-form-error" role="alert">{error}</p>}
      <div className="booking-form-actions">
        <button className="booking-submit" disabled={isSaving} type="submit">
          {isSaving ? 'Booking bed…' : 'Confirm booking'}
        </button>
        <button
          className="booking-cancel"
          disabled={isSaving}
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default BookingForm
