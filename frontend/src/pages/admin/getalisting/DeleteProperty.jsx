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
          : 'Unable to delete this property.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="property-delete-control">
      <button
        className="property-action-button property-delete-button"
        onClick={() => {
          setError('')
          setIsConfirmOpen(true)
        }}
        type="button"
      >
        <Trash2 aria-hidden="true" />
        Delete property
      </button>
      {isConfirmOpen && (
        <div className="property-delete-confirm" role="group" aria-label="Confirm property deletion">
          <p>Delete {apartmentName}? This action cannot be undone.</p>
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
              className="property-action-button"
              disabled={isDeleting}
              onClick={() => setIsConfirmOpen(false)}
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default DeleteProperty
