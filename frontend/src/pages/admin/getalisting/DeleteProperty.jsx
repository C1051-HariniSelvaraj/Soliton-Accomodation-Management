import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { deleteApartment } from '../../../api/apartments.js'
import './DeleteProperty.css'

function DeleteProperty({ apartmentId, apartmentName, onDeleted }) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    setError('')
    setIsDeleting(true)
    try {
      await deleteApartment(apartmentId)
      onDeleted(apartmentId)
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this apartment.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="property-delete-control">
      <button
        aria-label="Delete apartment"
        className="property-action-button property-delete-button"
        onClick={() => {
          setError('')
          setIsConfirmOpen(true)
        }}
        title="Delete apartment"
        type="button"
      >
        <Trash2 aria-hidden="true" />
      </button>
      {isConfirmOpen && (
        <div className="property-delete-overlay">
          <div
            aria-describedby="property-delete-description"
            aria-labelledby="property-delete-heading"
            aria-modal="true"
            className="property-delete-confirm"
            role="alertdialog"
          >
            <h3 id="property-delete-heading">Delete apartment?</h3>
            <p id="property-delete-description">
              Delete {apartmentName}? This action cannot be undone.
            </p>
            {error && <p className="property-delete-error" role="alert">{error}</p>}
            <div className="property-action-buttons">
              <button
                className="property-action-button property-delete-button"
                disabled={isDeleting}
                onClick={handleDelete}
                type="button"
              >
                <Trash2 aria-hidden="true" />
                {isDeleting ? 'Deleting…' : 'Confirm delete'}
              </button>
              <button
                autoFocus
                className="property-action-button"
                disabled={isDeleting}
                onClick={() => setIsConfirmOpen(false)}
                type="button"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DeleteProperty
